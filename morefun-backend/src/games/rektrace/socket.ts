import { Server, Socket } from 'socket.io';
import { binanceService } from '../../services/binance';
import { addPlayer, removePlayer, updateGameLoop, openPosition, closePosition, PositionType } from './logic';

let globalCurrentPrice = 0;

const calculateMidPrice = (bids: string[][], asks: string[][]): number => {
  if (!bids.length || !asks.length) return 0;
  return (parseFloat(bids[0][0]) + parseFloat(asks[0][0])) / 2;
};

export const setupRektSocket = (io: Server) => {
  const rektNamespace = io.of('/rektrace');

  binanceService.subscribe((bids, asks) => {
    const price = calculateMidPrice(bids, asks);
    if (price > 0) globalCurrentPrice = price;

    const leaderboard = updateGameLoop(globalCurrentPrice);
    
    rektNamespace.volatile.emit('game_update', {
      price: globalCurrentPrice,
      leaderboard
    });
  });

  rektNamespace.on('connection', (socket: Socket) => {
    // console.log(`[RektRace] User Connected: ${socket.id}`);
    addPlayer(socket.id);

    socket.on('trade_action', (action: { type: PositionType | 'CLOSE', amount?: number, leverage?: number }) => {
        // console.log(`[Trade Action] User:${socket.id} | Type:${action.type}`);

        if (globalCurrentPrice === 0) return;

        if (action.type === 'CLOSE') {
            closePosition(socket.id, globalCurrentPrice);
            socket.emit('trade_closed');
        } else {
            const betAmount = action.amount || 0;
            const betLeverage = action.leverage || 1;
            openPosition(socket.id, action.type as PositionType, globalCurrentPrice, betAmount, betLeverage);
        }

        // 즉시 상태 업데이트 전송
        const leaderboard = updateGameLoop(globalCurrentPrice);
        rektNamespace.emit('game_update', {
            price: globalCurrentPrice,
            leaderboard
        });
    });

    socket.on('disconnect', () => {
      removePlayer(socket.id);
    });
  });
};