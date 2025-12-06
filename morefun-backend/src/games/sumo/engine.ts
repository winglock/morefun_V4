export type GamePhase = 'BETTING' | 'BATTLE' | 'RESULT';

export interface SumoState {
  phase: GamePhase;
  timeLeft: number;
  position: number;   // -100 ~ 100
  velocity: number;
  winner: 'RED' | 'GREEN' | null;  // DRAW 제거
}

let currentState: SumoState = {
  phase: 'BETTING',
  timeLeft: 10,
  position: 0,
  velocity: 0,
  winner: null
};

// ✅ 설정값 수정: 더 빠르고 역동적으로
const BATTLE_DURATION = 30;
const SPEED_FACTOR = 0.8;      // 0.2 → 0.8 (4배 빠름)
const MAX_SPEED = 5.0;         // 1.5 → 5.0 (최대 속도 증가)
const INERTIA = 0.85;          // 관성 (낮을수록 반응 빠름)
const ACCELERATION = 0.15;     // 가속도 (높을수록 반응 빠름)

export const getGameState = () => currentState;

export const updateGameLoop = (bids: string[][], asks: string[][], dt: number) => {
  // Optional
};

// ✅ 물리 엔진 - 더 빠르고 역동적
export const calculatePhysics = (bids: string[][], asks: string[][]) => {
  if (currentState.phase !== 'BATTLE') return currentState;

  if (!bids.length || !asks.length) return currentState;

  // 상위 10호가 사용 (더 민감하게)
  const depth = 10; 
  const totalBids = bids.slice(0, depth).reduce((acc, curr) => acc + parseFloat(curr[1]), 0);
  const totalAsks = asks.slice(0, depth).reduce((acc, curr) => acc + parseFloat(curr[1]), 0);

  if (totalBids + totalAsks === 0) return currentState;

  // 압력 공식 (-1 ~ 1)
  const pressure = (totalBids - totalAsks) / (totalBids + totalAsks);

  // ✅ 압력 증폭 (더 큰 움직임)
  const amplifiedPressure = pressure * 1.5;

  // ✅ 속도 계산 (더 빠른 반응)
  const targetVelocity = amplifiedPressure * SPEED_FACTOR;
  currentState.velocity = (currentState.velocity * INERTIA) + (targetVelocity * ACCELERATION);

  // ✅ 속도 제한
  currentState.velocity = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, currentState.velocity));

  // ✅ 위치 이동
  currentState.position += currentState.velocity;

  // ✅ 위치 제한 (-100 ~ 100)
  currentState.position = Math.max(-100, Math.min(100, currentState.position));

  // ✅ 즉시 승리 판정 (100 또는 -100 도달 시)
  if (currentState.position >= 100) {
    currentState.position = 100;
    currentState.winner = 'GREEN';
    currentState.phase = 'RESULT';
    currentState.timeLeft = 5;
  } else if (currentState.position <= -100) {
    currentState.position = -100;
    currentState.winner = 'RED';
    currentState.phase = 'RESULT';
    currentState.timeLeft = 5;
  }

  return currentState;
};

// ✅ 상태 전이 - 무승부 없음
export const tickTimer = () => {
  if (currentState.timeLeft > 0) {
    currentState.timeLeft--;
  } else {
    switch (currentState.phase) {
      case 'BETTING':
        currentState.phase = 'BATTLE';
        currentState.timeLeft = BATTLE_DURATION;
        currentState.position = 0;
        currentState.velocity = 0;
        currentState.winner = null;
        break;
      
      case 'BATTLE':
        // ✅ 타임아웃: 무조건 승자 결정 (무승부 없음)
        currentState.phase = 'RESULT';
        currentState.timeLeft = 5;
        
        // 중앙선(0) 기준으로 더 멀리 밀어낸 쪽이 승리
        if (currentState.position > 0) {
          currentState.winner = 'GREEN';  // 양수 = LONG 승리
        } else if (currentState.position < 0) {
          currentState.winner = 'RED';    // 음수 = SHORT 승리
        } else {
          // 정확히 0인 경우 (매우 드묾) - 마지막 속도 방향으로 결정
          currentState.winner = currentState.velocity >= 0 ? 'GREEN' : 'RED';
        }
        break;

      case 'RESULT':
        currentState.phase = 'BETTING';
        currentState.timeLeft = 10;
        currentState.position = 0;
        currentState.velocity = 0;
        currentState.winner = null;
        break;
    }
  }
  return currentState;
};

// ✅ 게임 강제 시작 (개인 게임용)
export const startPersonalGame = () => {
  currentState = {
    phase: 'BATTLE',
    timeLeft: BATTLE_DURATION,
    position: 0,
    velocity: 0,
    winner: null
  };
  return currentState;
};

// ✅ 게임 리셋
export const resetGame = () => {
  currentState = {
    phase: 'BETTING',
    timeLeft: 10,
    position: 0,
    velocity: 0,
    winner: null
  };
  return currentState;
};