import { Server, Socket } from 'socket.io';
import { startGame, makeGuess, cashOut, sanitizeSession } from './logic';

export const setupDeathFunSocket = (io: Server) => {
  const dfNamespace = io.of('/deathfun');

  dfNamespace.on('connection', (socket: Socket) => {
    // 게임 시작 (isDemo 파라미터 수신)
    socket.on('start_game', (data: { betAmount: number, isDemo?: boolean }) => {
      const bet = data.betAmount || 100;
      const isDemo = data.isDemo || false;
      
      const session = startGame(socket.id, bet, isDemo);
      socket.emit('game_update', sanitizeSession(session));
    });

    socket.on('select_tile', (colIndex: number) => {
      const session = makeGuess(socket.id, colIndex);
      if (session) {
        socket.emit('game_update', sanitizeSession(session));
        
        if (session.status !== 'PLAYING') {
          socket.emit('game_over', { 
            result: session.status, 
            profit: session.profit,
            isDemo: session.isDemo 
          });
        }
      }
    });

    socket.on('cash_out', () => {
      const session = cashOut(socket.id);
      if (session) {
        socket.emit('game_update', sanitizeSession(session));
        socket.emit('game_over', { 
          result: 'CASHED_OUT', 
          profit: session.profit,
          isDemo: session.isDemo 
        });
      }
    });
  });
};