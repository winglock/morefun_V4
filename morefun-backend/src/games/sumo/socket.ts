import { Server, Socket } from 'socket.io';
import { binanceService } from '../../services/binance';
import { calculatePhysics, tickTimer, getGameState } from './engine';

export const setupSumoSocket = (io: Server) => {
  const sumoNamespace = io.of('/sumo');

  // 1. [빠른 루프] 물리 엔진 업데이트 (100ms 마다) - 바이낸스 데이터 수신 시
  binanceService.subscribe((bids, asks) => {
    const state = calculatePhysics(bids, asks);
    sumoNamespace.volatile.emit('game_update', state);
  });

  // 2. [느린 루프] 타이머 및 상태 관리 (1초 마다)
  setInterval(() => {
    const state = tickTimer();
    // 상태가 바뀌거나 시간이 흐르면 중요 업데이트 전송
    sumoNamespace.emit('game_state', state);
  }, 1000);

  sumoNamespace.on('connection', (socket: Socket) => {
    // 입장 시 현재 상태 전송
    socket.emit('game_state', getGameState());

    // 베팅 (실제 로직은 DB연동 필요하지만 여기선 로그만)
    socket.on('place_bet', (data: { side: 'RED' | 'GREEN', amount: number }) => {
      // console.log(`[Sumo] Bet placed: ${socket.id} on ${data.side}`);
      socket.emit('bet_confirmed', data);
    });
  });
};