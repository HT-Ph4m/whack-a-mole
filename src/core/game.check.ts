import assert from 'node:assert/strict';
import { canTransition, createInitialGameState, transition, step, apply } from './game.ts';
import { pickFreeHole, pickKind } from './spawn.ts';
import { DEFAULT_CONFIG } from './config.ts';
import { PHASES, type Mole } from './types.ts';

/** Máy random giả cho test: trả về lần lượt các số được truyền vào, hết thì quay vòng. */
class FakeRandom {
  private readonly values: number[];
  private index = 0;

  constructor(...values: number[]) {
    this.values = values;
  }

  // Arrow function để giữ `this` khi truyền `fake.next` đi (giống delegate trong C#)
  readonly next = (): number => {
    const value = this.values[this.index % this.values.length];
    this.index++;
    return value;
  };
}

assert.equal(canTransition('idle', 'countdown'), true);
assert.equal(canTransition('countdown', 'playing'), true);
assert.equal(canTransition('playing', 'paused'), true);
assert.equal(canTransition('playing', 'gameover'), true);
assert.equal(canTransition('paused', 'playing'), true);
assert.equal(canTransition('paused', 'idle'), true);
assert.equal(canTransition('gameover', 'idle'), true);

assert.equal(canTransition('idle', 'playing'), false);
assert.equal(canTransition('idle', 'paused'), false);
assert.equal(canTransition('countdown', 'paused'), false);
assert.equal(canTransition('countdown', 'gameover'), false);
assert.equal(canTransition('countdown', 'idle'), false);
assert.equal(canTransition('paused', 'gameover'), false);
assert.equal(canTransition('playing', 'countdown'), false);
assert.equal(canTransition('gameover', 'countdown'), false);
assert.equal(canTransition('gameover', 'playing'), false);
assert.equal(canTransition('playing', 'idle'), false);
assert.equal(canTransition('paused', 'countdown'), false);

//vòng lặp kiểm tra tất cả các cặp trạng thái trùng hợp
for (const p of PHASES) {
  assert.equal(canTransition(p, p), false, `${p} → ${p} phải bị cấm`);
}

const s = createInitialGameState(DEFAULT_CONFIG);
assert.equal(s.phase, 'idle');
assert.equal(s.countdownLeft, DEFAULT_CONFIG.countdownMs);
assert.equal(s.timeLeft, DEFAULT_CONFIG.roundMs);
assert.equal(s.score, 0);
assert.equal(s.spawnIn, 0);
assert.equal(s.nextId, 0);
assert.deepEqual(s.holes, new Array(DEFAULT_CONFIG.holeCount).fill(null));

const s4 = createInitialGameState({ ...DEFAULT_CONFIG, holeCount: 4 });
assert.equal(s4.holes.length, 4);

const t = createInitialGameState(DEFAULT_CONFIG);
assert.equal(transition(t, 'paused'), false);  // idle → paused: bị cấm
assert.equal(t.phase, 'idle');                 // phase không đổi
// bạn viết tiếp: transition sang 'countdown' → true, và phase phải là 'countdown'
assert.equal(transition(t, 'countdown'), true);  // idle → countdown: được phép
assert.equal(t.phase, 'countdown');

assert.equal(transition(t, 'playing'), true);  // countdown → playing: được phép
assert.equal(t.phase, 'playing');

assert.equal(transition(t, 'countdown'), false);  // playing → countdown: không được phép
assert.equal(t.phase, 'playing');  // phase không đổi

const c = createInitialGameState(DEFAULT_CONFIG);
c.phase = 'countdown';
for (let i = 0; i < 50; i++) step(c, DEFAULT_CONFIG, 100, Math.random);   // 40 × 100ms = 4 giây > 3 giây countdown
assert.equal(c.phase, 'playing');

for (let i = 0; i < 250; i++) step(c, DEFAULT_CONFIG, 100, Math.random); // 250 × 100ms = 25 giây < 30 giây round
assert.equal(c.phase, 'playing');

for (let i = 0; i < 10; i++) step(c, DEFAULT_CONFIG, 10000, Math.random); // 10 × 10000ms = 100 giây > 30 giây round nhưng mỗi lần step chỉ được tính tối đa 100ms nên chỉ tốn 10x100 => round vẫn chưa kết thúc

c.phase = 'paused';
for (let i = 0; i < 10; i++) step(c, DEFAULT_CONFIG, 100, Math.random);
assert.equal(c.timeLeft, 2000); // còn 5 giây

c.phase = 'playing';
for (let i = 0; i < 60; i++) step(c, DEFAULT_CONFIG, 100, Math.random); // 60 × 100ms = 6 giây > 5 giây còn lại trong round
assert.equal(c.phase, 'gameover');
assert.equal(transition(c, 'paused'), false); // gameover → paused: không được phép
assert.equal(transition(c, 'idle'), true); // gameover → idle: được phép

const g = createInitialGameState(DEFAULT_CONFIG);
g.phase = 'playing';
g.timeLeft = 20;
step(g, DEFAULT_CONFIG, 50, Math.random);
assert.equal(g.phase, 'gameover'); // timeLeft = 20 - 50 = -30 < 0 nên chuyển sang gameover
assert.equal(g.timeLeft, 0);

assert.equal(pickKind(DEFAULT_CONFIG.weights, () => 0), 'normal');
assert.equal(pickKind(DEFAULT_CONFIG.weights, () => 0.5), 'normal');
assert.equal(pickKind(DEFAULT_CONFIG.weights, () => 0.75), 'bonus');
assert.equal(pickKind(DEFAULT_CONFIG.weights, () => 0.9), 'bomb');

let normal: Mole | null = { id: 1, kind: 'normal', age: 0, ttl: 1000, hitAt: null };
let bonus: Mole | null = { id: 2, kind: 'bonus', age: 0, ttl: 1000, hitAt: null };
let bomb: Mole | null = { id: 3, kind: 'bomb', age: 0, ttl: 1000, hitAt: null };

assert.equal(pickFreeHole([null, null, null,null, null, null,null, null, null], () => 0), 0);
assert.equal(pickFreeHole([normal, null, null,null, null, null,null, null, null], () => 0.21), 2);
assert.equal(pickFreeHole([null, null, null,null, normal, null,null, null, null], () => 0.5), 5);
assert.equal(pickFreeHole([normal, null, null,null, null, bonus,null, null, null], () => 0.7), 6);
assert.equal(pickFreeHole([normal, null, null,bonus, null, null,null, bomb, null], () => 0.99), 8);

const sp = createInitialGameState(DEFAULT_CONFIG);
sp.phase = 'playing';                                  // spawnIn ban đầu đã là 0
step(sp, DEFAULT_CONFIG, 16, new FakeRandom(0.7, 0).next);            
assert.equal(sp.holes[6]?.kind, 'normal');
assert.equal(sp.holes[6]?.id, 0);
assert.equal(sp.nextId, 1);

const sp2 = createInitialGameState(DEFAULT_CONFIG);
sp2.phase = 'playing';  
const fake2 = new FakeRandom(0.7, 0, 0.6875, 0.8); 
step(sp2, DEFAULT_CONFIG, 16, fake2.next);
for (let i = 0; i < 8; i++) step(sp2, DEFAULT_CONFIG, 100, fake2.next);
assert.equal(sp2.holes[6]?.id, 0);
assert.equal(sp2.holes[6]?.kind, 'normal');
assert.equal(sp2.holes[6]?.hitAt, null);      // con số 0 chưa bị đập
assert.equal(sp2.holes[5]?.id, 1);
assert.equal(sp2.holes[5]?.kind, 'bonus');

const fullMole: Mole = { id: 1, kind: 'normal', age: 0, ttl: 1000, hitAt: null };
assert.equal(pickFreeHole(new Array(9).fill(fullMole), () => 0.5), null);

const ln = createInitialGameState(DEFAULT_CONFIG);
ln.phase = 'playing';
ln.spawnIn = 9999;                                                       // không cho spawn thêm
ln.holes[3] = { id: 1, kind: 'normal', age: 950, ttl: 1000, hitAt: 950 };
step(ln, DEFAULT_CONFIG, 100, Math.random);                              // age 1050: quá ttl, chưa hết linger
assert.notEqual(ln.holes[3], null, 'mole bị đập phải ở lại đủ linger');
step(ln, DEFAULT_CONFIG, 100, Math.random);                              // age 1150 ≥ 950 + 150
assert.equal(ln.holes[3], null);

const a = createInitialGameState(DEFAULT_CONFIG);
assert.equal(apply(a, DEFAULT_CONFIG, { type: 'pause' }).phase, 'idle');      // idle không pause được
assert.equal(apply(a, DEFAULT_CONFIG, { type: 'start' }).phase, 'countdown');


// đang 'playing' mà reset → bị từ chối, phase vẫn 'playing'
const pl = createInitialGameState(DEFAULT_CONFIG);
pl.phase = 'playing';
assert.equal(apply(pl, DEFAULT_CONFIG, { type: 'reset' }).phase, 'playing');   // bị từ chối

// đang 'playing', score = 50 mà reset
const pl2 = createInitialGameState(DEFAULT_CONFIG);
pl2.phase = 'playing';
pl2.score = 50;
assert.equal(apply(pl2, DEFAULT_CONFIG, {type: 'reset' }).score, 50)
assert.equal(apply(pl2, DEFAULT_CONFIG, {type: 'pause' }).score, 50)

// đang 'gameover' và score = 100 điểm, 'reset' thì socer = 0 và phase về idle
pl2.phase = 'gameover';
pl2.score = 100;
assert.equal(apply(pl2, DEFAULT_CONFIG, {type: 'reset' }).score, 0)
assert.equal(apply(pl2, DEFAULT_CONFIG, {type: 'reset' }).phase, 'idle')

// đang 'paused', score = 50
const pl3 = createInitialGameState(DEFAULT_CONFIG);
pl3.phase = 'paused';
pl3.score = 50;
assert.equal(apply(pl3, DEFAULT_CONFIG, {type: 'reset' }).score, 0)

const w = createInitialGameState(DEFAULT_CONFIG);
w.phase = 'playing';
w.holes[4] = { id: 1, kind: 'normal', age: 300, ttl: 1200, hitAt: null };
apply(w, DEFAULT_CONFIG, { type: 'whack', hole: 4 });
assert.equal(w.score, 10);

// Sau 800ms, bonus xuất hiện ở ô 9 (holes[8]); đập trúng thì được cộng điểm bonus
const b9 = createInitialGameState(DEFAULT_CONFIG);
b9.phase = 'playing';
b9.spawnIn = 800;                                       // mole đầu tiên chờ 800ms mới xuất hiện
const fake9 = new FakeRandom(8.5 / 9, 0.8);                         // lần 1 → hố 8, lần 2 → bonus

for (let i = 0; i < 7; i++) step(b9, DEFAULT_CONFIG, 100, fake9.next);   // 700ms
assert.equal(b9.holes[8]=== null, true, 'chưa đủ 800ms thì chưa có mole');

step(b9, DEFAULT_CONFIG, 100, fake9.next);                    // 800ms → spawn
assert.equal(b9.holes[8]?.kind, 'bonus');

apply(b9, DEFAULT_CONFIG, { type: 'whack', hole: 8 });
assert.equal(b9.score, DEFAULT_CONFIG.points.bonus);    // +20
assert.equal(b9.holes[8]?.hitAt, 0);                    // bị đập ngay lúc age = 0

apply(b9, DEFAULT_CONFIG, { type: 'whack', hole: 8 });  // đập thêm lần nữa
assert.equal(b9.score, DEFAULT_CONFIG.points.bonus);    // vẫn +20, không cộng thêm

console.log('✔ core checks passed');