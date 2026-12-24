import './style.css';
import { apply, createInitialGameState, step } from './core/game.ts';
import { DEFAULT_CONFIG } from './core/config.ts';
import type { Command } from './core/types.ts';
import { createView, render, type Action } from './render.ts';
import { setMusic, unlockAudio } from './music.ts';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Không tìm thấy #app trong index.html');

const view = createView(root, DEFAULT_CONFIG.holeCount);
let state = createInitialGameState(DEFAULT_CONFIG);
let musicOn = true;
let last: number | null = null;

// Cửa duy nhất để input chạm vào state
function send(cmd: Command): void {
  state = apply(state, DEFAULT_CONFIG, cmd);
}

// Nút điều khiển dùng 'click': chạy được bằng chuột, cảm ứng VÀ bàn phím (Tab + Enter/Space)
function on(action: Action, handler: () => void): void {
  view.controls[action].addEventListener('click', () => {
    unlockAudio();
    handler();
  });
}
on('start', () => send({ type: 'start' }));
on('pause', () => send({ type: 'pause' }));
on('resume', () => send({ type: 'resume' }));
on('menu', () => send({ type: 'reset' }));
on('replay', () => {
  send({ type: 'reset' }); // gameover → idle
  send({ type: 'start' }); // idle → countdown
});
on('music', () => {
  musicOn = !musicOn;
});

// Hố dùng 'pointerdown': phản hồi ngay khi chạm, mỗi ngón tay là một sự kiện riêng (multi-touch)
document.addEventListener('pointerdown', (e) => {
  const hole = e.target instanceof Element ? e.target.closest<HTMLElement>('.hole') : null;
  if (hole) send({ type: 'whack', hole: Number(hole.dataset.index) }); // apply tự bỏ qua nếu không đang chơi
});

// ponytail: chưa có phím 1–9 để đập — Task 6
document.addEventListener('keydown', (e) => {
  if (e.repeat) return; // giữ phím không lặp lệnh
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    unlockAudio();
    send({ type: state.phase === 'paused' ? 'resume' : 'pause' });
  }
});

// Ẩn tab thì tự pause (apply tự từ chối nếu không phải đang playing)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) send({ type: 'pause' });
});

function frame(now: number): void {
  const dt = last === null ? 0 : now - last;
  last = now;
  step(state, DEFAULT_CONFIG, dt, Math.random);
  setMusic(musicOn && (state.phase === 'countdown' || state.phase === 'playing'));
  render(view, state, musicOn);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
