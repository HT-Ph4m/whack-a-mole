import type { GameState, Phase } from './core/types.ts';

export type Action = 'start' | 'pause' | 'resume' | 'menu' | 'replay' | 'music';

export interface View {
  readonly hud: HTMLElement;
  readonly message: HTMLElement;
  readonly holes: readonly HTMLButtonElement[];
  readonly controls: Readonly<Record<Action, HTMLButtonElement>>;
}

const LABEL: Record<Exclude<Action, 'music'>, string> = {
  start: '▶ Bắt đầu',
  pause: '⏸ Tạm dừng',
  resume: '▶ Tiếp tục',
  menu: '⌂ Về menu',
  replay: '↺ Chơi lại',
};

// Nút nào hiện ở phase nào. Nút nhạc luôn hiện.
const VISIBLE: Record<Phase, readonly Action[]> = {
  idle: ['start'],
  countdown: [],
  playing: ['pause'],
  paused: ['resume', 'menu'],
  gameover: ['replay', 'menu'],
};

function el(tag: string, className: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = className;
  return e;
}

function button(className: string, text = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = text;
  return b;
}

/** Dựng DOM một lần duy nhất. Mỗi frame chỉ cập nhật, không tạo lại. */
export function createView(root: HTMLElement, holeCount: number): View {
  const hud = el('div', 'hud');
  const board = el('div', 'board');
  const message = el('div', 'message');
  const holes = Array.from({ length: holeCount }, (_, i) => {
    const b = button('hole');
    b.dataset.index = String(i);
    b.setAttribute('aria-label', `Hố ${i + 1}`);
    b.append(el('span', 'mole'));
    board.append(b);
    return b;
  });
  const controls: Record<Action, HTMLButtonElement> = {
    start: button('control primary', LABEL.start),
    pause: button('control', LABEL.pause),
    resume: button('control primary', LABEL.resume),
    menu: button('control', LABEL.menu),
    replay: button('control primary', LABEL.replay),
    music: button('control'),
  };
  const bar = el('div', 'controls');
  bar.append(...Object.values(controls));
  root.replaceChildren(hud, board, message, bar);
  return { hud, message, holes, controls };
}

const secs = (ms: number) => Math.ceil(ms / 1000);

const MESSAGE: Record<Phase, (s: Readonly<GameState>) => string> = {
  idle: () => 'Đập chuột, né bom!',
  countdown: (s) => String(secs(s.countdownLeft)),
  playing: () => '',
  paused: () => 'Tạm dừng',
  gameover: (s) => `Hết giờ! ${s.score} điểm`,
};

function setText(e: HTMLElement, text: string): void {
  if (e.textContent !== text) e.textContent = text; // tránh ghi DOM khi không đổi
}

/** Chỉ ĐỌC state rồi phản chiếu lên DOM. Không bao giờ sửa state. */
export function render(view: View, state: Readonly<GameState>, musicOn: boolean): void {
  setText(view.hud, `⏱ ${secs(state.timeLeft)}s   ★ ${state.score}`);
  setText(view.message, MESSAGE[state.phase](state));

  const visible = VISIBLE[state.phase];
  for (const action of Object.keys(LABEL) as Exclude<Action, 'music'>[]) {
    view.controls[action].hidden = !visible.includes(action);
  }
  setText(view.controls.music, musicOn ? '🔊 Nhạc: bật' : '🔇 Nhạc: tắt');
  view.controls.music.setAttribute('aria-pressed', String(musicOn));

  state.holes.forEach((mole, i) => {
    const b = view.holes[i];
    b.classList.toggle('up', mole !== null);
    b.classList.toggle('hit', mole !== null && mole.hitAt !== null);
    if (mole !== null) b.dataset.kind = mole.kind; // giữ màu cũ khi mole đang lặn xuống
  });
}
