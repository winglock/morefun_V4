import WebSocket from 'ws';
import { EventEmitter } from 'events';

type OrderBookHandler = (bids: string[][], asks: string[][]) => void;

interface OrderBookData {
  symbol: string;
  bids: string[][];
  asks: string[][];
  lastUpdateId?: number;
  eventTime?: number;
}

export class BinanceService extends EventEmitter {
  private ws: WebSocket | null = null;
  private callbacks: OrderBookHandler[] = [];
  private pingInterval: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private connectionCheckInterval: NodeJS.Timeout | null = null;
  
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private baseReconnectDelay = 1000;
  private maxReconnectDelay = 30000;
  private resetReconnectAfter = 300000; // 5분
  
  private isIntentionallyClosed = false;
  private lastMessageTime = Date.now();
  private lastSuccessfulConnection = 0;
  private connectionStartTime = 0;
  
  private symbol = 'btcusdt';
  private depth = 10;
  private updateSpeed = '100ms'; // 100ms, 1000ms
  
  // 메시지 버퍼링
  private messageBuffer: OrderBookData[] = [];
  private maxBufferSize = 100;
  private lastFlushTime = Date.now();
  private flushInterval = 1000; // 1초마다 플러시

  constructor(symbol: string = 'btcusdt', depth: number = 10) {
    super();
    this.symbol = symbol.toLowerCase();
    this.depth = depth;
    this.connect();
  }

  private connect() {
    // GitHub 저장소 방식: 기본 WebSocket 엔드포인트
    const WS_URL = 'wss://stream.binance.com:9443/ws';
    
    this.cleanup();
    this.isIntentionallyClosed = false;
    this.connectionStartTime = Date.now();
    
    console.log(`🔌 Connecting to Binance (attempt ${this.reconnectAttempts + 1})...`);
    
    this.ws = new WebSocket(WS_URL, {
      handshakeTimeout: 10000,
      perMessageDeflate: false, // 성능 향상
      skipUTF8Validation: true, // 성능 향상
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    if (!this.ws) return;

    this.ws.on('open', () => {
      const connectionTime = Date.now() - this.connectionStartTime;
      console.log(`✅ Connected in ${connectionTime}ms`);
      
      // SUBSCRIBE 메시지 전송
      this.subscribeToStream();
      
      this.reconnectAttempts = 0;
      this.lastMessageTime = Date.now();
      this.lastSuccessfulConnection = Date.now();
      
      this.startPing();
      this.startConnectionCheck();
      
      this.emit('connected');
    });

    this.ws.on('message', (data: WebSocket.Data) => {
      this.handleMessage(data);
    });

    this.ws.on('ping', () => {
      this.lastMessageTime = Date.now();
    });

    this.ws.on('pong', () => {
      this.lastMessageTime = Date.now();
    });

    this.ws.on('close', (code, reason) => {
      this.handleClose(code, reason);
    });

    this.ws.on('error', (error: any) => {
      this.handleError(error);
    });
  }

  private subscribeToStream() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const subscribeMsg = {
      method: 'SUBSCRIBE',
      params: [
        `${this.symbol}@depth${this.depth}@${this.updateSpeed}`
      ],
      id: 1
    };
    
    try {
      this.ws.send(JSON.stringify(subscribeMsg));
      console.log('📤 Subscribed to:', subscribeMsg.params[0]);
    } catch (error) {
      console.error('❌ Subscribe failed:', error);
    }
  }

  private handleMessage(data: WebSocket.Data) {
    this.lastMessageTime = Date.now();
    
    try {
      const parsed = JSON.parse(data.toString());
      
      // 구독 확인 응답
      if (parsed.result === null && parsed.id === 1) {
        console.log('✅ Subscription confirmed');
        return;
      }
      
      // 실제 오더북 데이터
      if (parsed.bids && parsed.asks) {
        this.processOrderBookData(parsed);
      }
      
      // 에러 응답 처리
      if (parsed.error) {
        console.error('❌ Binance error:', parsed.error);
      }
      
    } catch (error) {
      console.error('❌ Parse error:', error);
    }
  }

  private processOrderBookData(data: any) {
    const orderBookData: OrderBookData = {
      symbol: data.s || this.symbol,
      bids: data.bids || [],
      asks: data.asks || [],
      lastUpdateId: data.lastUpdateId || data.u,
      eventTime: data.E
    };
    
    // 버퍼링 (배치 처리)
    this.messageBuffer.push(orderBookData);
    
    // 버퍼가 가득 찼거나 일정 시간이 지나면 플러시
    const timeSinceLastFlush = Date.now() - this.lastFlushTime;
    if (this.messageBuffer.length >= this.maxBufferSize || 
        timeSinceLastFlush >= this.flushInterval) {
      this.flushBuffer();
    }
  }

  private flushBuffer() {
    if (this.messageBuffer.length === 0) return;
    
    // 가장 최신 데이터만 콜백으로 전달
    const latestData = this.messageBuffer[this.messageBuffer.length - 1];
    this.notify(latestData.bids, latestData.asks);
    
    // 버퍼 초기화
    this.messageBuffer = [];
    this.lastFlushTime = Date.now();
  }

  private handleClose(code: number, reason: Buffer) {
    if (this.isIntentionallyClosed) {
      console.log('🛑 Connection closed intentionally');
      return;
    }
    
    const uptime = Date.now() - this.connectionStartTime;
    const reasonStr = reason.toString() || 'none';
    
    console.log(`⚠️ Disconnected (code: ${code}, reason: ${reasonStr}, uptime: ${uptime}ms)`);
    
    this.cleanup();
    this.scheduleReconnect();
    this.emit('disconnected', code);
  }

  private handleError(error: any) {
    // ECONNRESET은 close에서 처리되므로 무시
    if (error.code === 'ECONNRESET') return;
    
    if (error.code === 'ETIMEDOUT') {
      console.log('⚠️ Connection timeout');
    } else if (error.code === 'ENOTFOUND') {
      console.error('❌ DNS resolution failed');
    } else {
      console.error('❌ WebSocket error:', error.code || error.message);
    }
    
    this.emit('error', error);
  }

  // GitHub 저장소 방식의 ping (1분마다)
  private startPing() {
    this.pingInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        try {
          this.ws.ping();
        } catch (error) {
          console.error('❌ Ping failed:', error);
        }
      }
    }, 60000); // 1분마다
  }

  // 연결 상태 모니터링
  private startConnectionCheck() {
    this.connectionCheckInterval = setInterval(() => {
      const timeSinceLastMessage = Date.now() - this.lastMessageTime;
      
      // 3분 동안 메시지 없으면 재연결
      if (timeSinceLastMessage > 180000) {
        console.log('⚠️ No message for 3 minutes, forcing reconnect...');
        this.forceReconnect();
      }
      
      // 성공적인 연결 후 일정 시간이 지나면 재연결 카운터 리셋
      const timeSinceSuccess = Date.now() - this.lastSuccessfulConnection;
      if (timeSinceSuccess > this.resetReconnectAfter && this.reconnectAttempts > 0) {
        console.log('🔄 Resetting reconnect counter after successful uptime');
        this.reconnectAttempts = 0;
      }
    }, 30000); // 30초마다 체크
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnect attempts reached. Giving up.');
      this.emit('max_reconnect_reached');
      return;
    }

    // 지수 백오프 with jitter
    const exponentialDelay = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts),
      this.maxReconnectDelay
    );
    
    // ±20% jitter 추가
    const jitter = exponentialDelay * 0.2 * (Math.random() - 0.5);
    const delay = exponentialDelay + jitter;
    
    console.log(`🔄 Reconnecting in ${Math.round(delay)}ms (attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts})`);
    
    this.reconnectAttempts++;
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private forceReconnect() {
    console.log('🔄 Force reconnecting...');
    this.isIntentionallyClosed = true;
    this.cleanup();
    
    setTimeout(() => {
      this.reconnectAttempts = 0;
      this.connect();
    }, 1000);
  }

  private cleanup() {
    // 버퍼 플러시
    this.flushBuffer();
    
    // 타이머 정리
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
      this.connectionCheckInterval = null;
    }
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    // WebSocket 정리
    if (this.ws) {
      this.ws.removeAllListeners();
      
      const state = this.ws.readyState;
      if (state === WebSocket.OPEN || state === WebSocket.CONNECTING) {
        try {
          this.ws.terminate();
        } catch (error) {
          // 이미 닫혔을 수 있음
        }
      }
      
      this.ws = null;
    }
  }

  // Public API
  public subscribe(callback: OrderBookHandler) {
    this.callbacks.push(callback);
  }

  public unsubscribe(callback: OrderBookHandler) {
    this.callbacks = this.callbacks.filter(cb => cb !== callback);
  }

  private notify(bids: string[][], asks: string[][]) {
    this.callbacks.forEach(cb => {
      try {
        cb(bids, asks);
      } catch (error) {
        console.error('❌ Callback error:', error);
      }
    });
  }

  public disconnect() {
    console.log('🛑 Disconnecting from Binance...');
    this.isIntentionallyClosed = true;
    this.cleanup();
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  public changeSymbol(symbol: string, depth: number = 10) {
    this.symbol = symbol.toLowerCase();
    this.depth = depth;
    
    if (this.isConnected()) {
      // 재구독
      this.subscribeToStream();
    }
  }

  // 통계 정보
  public getStats() {
    return {
      connected: this.isConnected(),
      reconnectAttempts: this.reconnectAttempts,
      uptime: Date.now() - this.connectionStartTime,
      timeSinceLastMessage: Date.now() - this.lastMessageTime,
      bufferSize: this.messageBuffer.length
    };
  }
}

export const binanceService = new BinanceService('btcusdt', 10);