import { pickFreeHole, pickKind } from './spawn.ts';
import type { Phase, GameState, Config, Mole, Command } from './types.ts';

const TRANSITIONS: Record<Phase, readonly Phase[]> = {
  idle: ['countdown'],
  countdown: ['playing'],
  playing: ['paused', 'gameover'],
  paused: ['playing', 'idle'],
  gameover: ['idle'],
};

// Kiểm tra xem có thể chuyển từ trạng thái hiện tại sang trạng thái mới hay không
export function canTransition(from: Phase, to: Phase): boolean {
  return TRANSITIONS[from].includes(to);
}

export function createInitialGameState(config: Config): GameState {
  return {
    phase: 'idle',
    countdownLeft: config.countdownMs,
    timeLeft: config.roundMs,
    score: 0,
    spawnIn: 0,
    holes: new Array<Mole | null>(config.holeCount).fill(null),
    nextId: 0,
  };
}

function assertNever(x: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(x)}`);
}

// Thực hiện chuyển đổi trạng thái của game nếu có thể
export function transition(state: GameState, to: Phase): boolean {
  // nếu canTransition(state.phase, to) thì đổi phase và trả về true; ngược lại trả về false
  if (canTransition(state.phase, to)) {
    state.phase = to;
    return true;
  }
  return false;
}

export function step(state: GameState, config: Config, dt: number, rng: () => number): void {
  dt = Math.min(dt, config.maxDtMs); // Giới hạn dt để tránh nhảy quá lớn
  switch (state.phase) {
     case 'idle': case 'paused': case 'gameover':
      // Không làm gì trong các trạng thái này
      break;
    case 'countdown':
      state.countdownLeft -= dt;
      if (state.countdownLeft <= 0) {
        state.countdownLeft = 0;
        transition(state, 'playing');
      }
      break;
    case 'playing':
      state.timeLeft -= dt;
      updateMoles(state, config, dt);
      trySpawnMole(state, config, dt, rng);
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        transition(state, 'gameover');
      }
      break;
    default: assertNever(state.phase);
  }
}

function updateMoles(state: GameState, config: Config, dt: number): void {
  for (let i = 0; i < state.holes.length; i++) {
    const mole = state.holes[i];
    if (mole === null)  continue;
    mole.age += dt; // Cập nhật tuổi của mole
    if (mole.hitAt === null) {
      // Nhánh 1: chưa bị đập → chỉ xét ttl
      if (mole.age >= mole.ttl) state.holes[i] = null;
    } else {
      // Nhánh 2: đã bị đập → chỉ xét linger, KHÔNG xét ttl
      if (mole.age >= mole.hitAt + config.hitLingerMs) state.holes[i] = null;
    }
  }
}

function trySpawnMole(state: GameState, config: Config, dt: number, rng: () => number): void {
  state.spawnIn -= dt; // Giảm thời gian còn lại trước khi spawn mole tiếp theo
  // Nếu thời gian spawn đã hết, thử spawn một mole mới
  if (state.spawnIn <= 0) {
    const holeIndex = pickFreeHole(state.holes, rng);
    // Nếu có lỗ trống, spawn một mole mới
    if (holeIndex !== null) {
      const kind = pickKind(config.weights, rng); // Chọn loại mole theo trọng số
      // Tạo mole mới và đặt vào lỗ trống
      state.holes[holeIndex] = {
        id: state.nextId++,
        kind,
        age: 0,
        ttl: config.moleTtlMs,
        hitAt: null,
      };
    }
    state.spawnIn = config.spawnEveryMs; // Reset thời gian spawn
  }
}

export function apply(state: GameState, config: Config, cmd: Command): GameState {
  switch (cmd.type) {
    case 'start':  transition(state, 'countdown'); return state;
    case 'pause':  transition(state, 'paused'); return state;
    case 'resume': transition(state, 'playing'); return state;
    case 'reset':  return canTransition(state.phase, 'idle') ? createInitialGameState(config) : state;
    case 'whack': {
      if (state.phase !== 'playing') return state;
      const hole = cmd.hole;
      if (!Number.isInteger(hole) || hole < 0 || hole >= state.holes.length) return state; // input không tin được 
      const mole = state.holes[hole];
      if (mole === null || mole.hitAt !== null) return state; // hố trống, hoặc đã bị đập rồi (chống đập 2 lần)
      mole.hitAt = mole.age;
      state.score = Math.max(0, state.score + config.points[mole.kind]);
      return state;
    }
    default:       return assertNever(cmd);
  }
}