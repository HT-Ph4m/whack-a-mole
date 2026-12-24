// Định nghĩa các kiểu dữ liệu về giai đoạn của game
export const PHASES = [ 'idle', 'countdown', 'playing', 'paused', 'gameover' ] as const;
export type Phase = (typeof PHASES)[number];

// Định nghĩa các kiểu dữ liệu về loại mole
export const MOLE_KINDS = ['normal', 'bonus', 'bomb'] as const;
export type MoleKind = (typeof MOLE_KINDS)[number];

// Định nghĩa các thuộc tính của mole
export interface Mole {
  readonly id: number;
  readonly kind: MoleKind;
  age: number; // Thời gian đã tồn tại của mole (ms)
  readonly ttl: number; // Thời gian tồn tại tối đa của mole (ms)
  hitAt: number | null; // Thời điểm mole bị hit (ms), null nếu chưa bị hit
}

export interface GameState {
  phase: Phase; // Giai đoạn hiện tại của game
  countdownLeft: number; // Thời gian còn lại trong giai đoạn countdown (ms)
  timeLeft: number; // Thời gian còn lại trong giai đoạn playing (ms)
  score: number; // Điểm số hiện tại của người chơi
  spawnIn: number; // Thời gian còn lại trước khi spawn mole tiếp theo (ms)
  readonly holes: (Mole | null)[]; // Mảng các lỗ, mỗi lỗ có thể chứa một mole hoặc null nếu không có mole
  nextId: number; // ID tiếp theo sẽ được gán cho mole mới
}

export type Command =
  | { type: 'start' }
  | { type: 'whack'; hole: number }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'reset' }

export  interface Config {
  readonly holeCount: number; // Số lượng lỗ trong game
  readonly countdownMs: number; // Thời gian countdown trước khi bắt đầu chơi (ms)
  readonly roundMs: number; // Thời gian chơi trong mỗi round (ms)
  readonly hitLingerMs: number; // Thời gian linger của mole sau khi bị hit (ms)
  readonly weights:  Readonly<Record<MoleKind, number>>; // Tỷ lệ xuất hiện của từng loại mole
  readonly points: Readonly<Record<MoleKind, number>>; // Điểm số nhận được khi hit từng loại mole
  readonly maxDtMs: number; // Khoảng thời gian tối đa giữa các lần update game state (ms)
  readonly spawnEveryMs: number; // Thời gian giữa các lần spawn mole (ms)
  readonly moleTtlMs: number; // Thời gian tồn tại tối đa của mole (ms)
}