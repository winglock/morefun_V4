// [Game Configuration]
const ROWS = 25;
const ROW_STRUCTURE = [
  7, 7, 7, 7, // 1~4층
  6, 6, 6,    // 5~7층
  5, 5, 5,    // 8~10층
  4, 4, 4,    // 11~13층
  3, 3, 3,    // 14~16층
  4, 4, 4,    // 17~19층
  5, 5, 5,    // 20~22층
  6, 6,       // 23~24층
  7           // 25층
];

const MULTIPLIERS = [
  1.10, 1.21, 1.33, 1.46,
  1.65, 1.88, 2.15,
  2.50, 2.95, 3.50,
  4.20, 5.10, 6.30,
  8.50, 11.50, 15.50,
  22.00, 30.00, 42.00,
  60.00, 85.00, 120.00,
  170.00, 240.00,
  380.00
];

export interface DeathFunSession {
  id: string;
  userId: string;
  betAmount: number;
  currentMultiplier: number;
  currentLevel: number;
  grid: number[][];
  revealed: number[][];
  status: 'PLAYING' | 'CASHED_OUT' | 'BUSTED' | 'WON';
  profit: number;
  isDemo: boolean;
}

const sessions: Record<string, DeathFunSession> = {};

// 그리드 생성
const generateGrid = (): number[][] => {
  const grid: number[][] = [];
  for (let i = 0; i < ROWS; i++) {
    const colCount = ROW_STRUCTURE[i];
    const row = Array(colCount).fill(0);
    
    // 랜덤한 위치에 지뢰(1) 심기
    const bombPos = Math.floor(Math.random() * colCount);
    row[bombPos] = 1;
    grid.push(row);
  }
  return grid;
};

// 게임 시작
export const startGame = (userId: string, betAmount: number, isDemo: boolean = false): DeathFunSession => {
  const session: DeathFunSession = {
    id: `df-${Date.now()}`,
    userId,
    betAmount,
    currentMultiplier: 1.0,
    currentLevel: 0,
    grid: generateGrid(),
    revealed: ROW_STRUCTURE.map(cols => Array(cols).fill(0)),
    status: 'PLAYING',
    profit: 0,
    isDemo
  };
  sessions[userId] = session;
  return session;
};

// 타일 선택
export const makeGuess = (userId: string, colIndex: number) => {
  const session = sessions[userId];
  if (!session || session.status !== 'PLAYING') return null;

  const level = session.currentLevel;
  if (level >= ROWS) return session;

  // 하우스 엣지 (데모 모드에서는 적용 안함)
  let isBomb = session.grid[level][colIndex] === 1;

  if (!isBomb && !session.isDemo) {
    const forcedLossChance = 0.10 + (level * 0.03);
    const randomVal = Math.random();

    if (randomVal < forcedLossChance) {
      const currentRow = session.grid[level];
      const actualBombIndex = currentRow.indexOf(1);
      
      if (actualBombIndex !== -1) {
        session.grid[level][actualBombIndex] = 0;
        session.grid[level][colIndex] = 1;
        isBomb = true;
      }
    }
  }

  if (isBomb) {
    session.status = 'BUSTED';
    session.profit = 0;
    session.revealed[level][colIndex] = 2;
  } else {
    session.revealed[level][colIndex] = 1;
    session.currentMultiplier = MULTIPLIERS[level];
    session.profit = session.betAmount * session.currentMultiplier;
    session.currentLevel++;

    if (session.currentLevel >= ROWS) {
      session.status = 'WON';
    }
  }

  return session;
};

// 익절
export const cashOut = (userId: string) => {
  const session = sessions[userId];
  if (!session || session.status !== 'PLAYING') return null;
  if (session.currentLevel === 0) return null;

  session.status = 'CASHED_OUT';
  return session;
};

// 클라이언트에게 보낼 데이터 정제
export const sanitizeSession = (session: DeathFunSession) => {
  const { grid, ...safeData } = session;
  
  if (session.status !== 'PLAYING') {
    return { ...safeData, grid }; 
  }
  
  return safeData;
};