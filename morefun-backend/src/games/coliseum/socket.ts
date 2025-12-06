import { Server, Socket } from 'socket.io';
import { binanceService } from '../../services/binance';
// ★ 수정: startBotGame -> startBotMatch (logic.ts에 정의된 이름으로 변경)
import { joinQueue, tryMatch, startBotMatch, setPlayerReady, updateRoomLoop, handleDisconnect } from './logic';

let globalCurrentPrice = 0;

const calculateMidPrice = (bids: string[][], asks: string[][]): number => {
  if (!bids.length || !asks.length) return 0;
  return (parseFloat(bids[0][0]) + parseFloat(asks[0][0])) / 2;
};

export const setupColiseumSocket = (io: Server) => {
  const coliseumNamespace = io.of('/coliseum');

  binanceService.subscribe((bids, asks) => {
    const price = calculateMidPrice(bids, asks);
    if (price > 0) globalCurrentPrice = price;

    const rooms = coliseumNamespace.adapter.rooms;
    if (rooms) {
      rooms.forEach((_, roomId) => {
        if (roomId.startsWith('room-')) {
             const roomState = updateRoomLoop(roomId, globalCurrentPrice);
             if (roomState) {
               coliseumNamespace.to(roomId).volatile.emit('game_update', { room: roomState, price: globalCurrentPrice });
             }
        }
      });
    }
  });

  coliseumNamespace.on('connection', (socket: Socket) => {
    // 1. 사람 vs 사람 매칭
    socket.on('join_queue', (callback) => {
      const added = joinQueue(socket.id);
      if (typeof callback === 'function') callback('OK');
      socket.emit('queue_status', 'waiting');
      
      const match = tryMatch();
      if (match) {
        const p1Socket = coliseumNamespace.sockets.get(match.playerA.id);
        const p2Socket = coliseumNamespace.sockets.get(match.playerB.id);
        if (p1Socket && p2Socket) {
          p1Socket.join(match.roomId);
          p2Socket.join(match.roomId);
          coliseumNamespace.to(match.roomId).emit('match_found', match);
        }
      }
    });

    // 2. 봇 vs 사람 매칭
    socket.on('join_bot_game', (callback) => {
      // ★ 수정: 올바른 함수명 사용
      const room = startBotMatch(socket.id);
      socket.join(room.roomId);
      
      if (typeof callback === 'function') callback('OK');
      
      // 즉시 매칭 성공 처리
      socket.emit('match_found', room);
    });

    // 3. 포지션 선택
    socket.on('select_side', (side: 'LONG' | 'SHORT') => {
      const room = setPlayerReady(socket.id, side, globalCurrentPrice);
      if (room) {
        coliseumNamespace.to(room.roomId).emit('game_update', { room, price: globalCurrentPrice });
      }
    });

    socket.on('disconnect', () => {
      const roomId = handleDisconnect(socket.id);
      if (roomId) {
        coliseumNamespace.to(roomId).emit('opponent_left');
      }
    });
  });
};