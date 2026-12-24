// Nhạc nền tự tạo bằng Web Audio API — không cần file âm thanh, không cần thư viện.
// ponytail: giai điệu 16 nốt lặp lại. Muốn dùng file thật: bỏ file vào public/music.mp3 rồi
//   const audio = new Audio('/music.mp3'); audio.loop = true; → audio.play() / audio.pause()

const A4 = 440; // Hz
const STEP_SEC = 0.16; // độ dài mỗi nốt
const VOLUME = 0.04;
// Số bán cung so với nốt A4; null = nghỉ
const MELODY: readonly (number | null)[] = [0, null, 3, 5, 7, null, 5, 3, 0, null, 3, 5, 3, 0, -2, null];

let ctx: AudioContext | null = null;
let timer: number | undefined;
let nextTime = 0; // thời điểm (giây, theo đồng hồ âm thanh) của nốt kế tiếp
let index = 0;

/** Gọi trong handler click/phím: trình duyệt chỉ cho phát âm thanh sau thao tác của người dùng. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    ctx.resume().catch(() => {});
  } catch {
    ctx = null; // trình duyệt không hỗ trợ: chơi không có nhạc
  }
}

/** Bật/tắt nhạc. Gọi mỗi frame cũng được: chỉ làm việc khi trạng thái thật sự đổi. */
export function setMusic(on: boolean): void {
  const playing = timer !== undefined;
  if (on === playing) return;
  if (!on) {
    clearInterval(timer);
    timer = undefined;
    return;
  }
  if (ctx === null) return; // chưa unlock: frame sau thử lại
  nextTime = ctx.currentTime + 0.05;
  timer = window.setInterval(schedule, 50);
}

// Lên lịch trước các nốt trong 0.2s tới theo đồng hồ âm thanh (chính xác hơn setInterval)
function schedule(): void {
  if (ctx === null) return;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime; // bị trễ thì bỏ qua, không phát dồn
  while (nextTime < ctx.currentTime + 0.2) {
    const semitone = MELODY[index % MELODY.length];
    if (semitone !== null) playNote(ctx, A4 * 2 ** (semitone / 12), nextTime);
    nextTime += STEP_SEC;
    index++;
  }
}

function playNote(audio: AudioContext, freq: number, at: number): void {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'square'; // tiếng "8-bit"
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(VOLUME, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + STEP_SEC * 0.9); // tắt dần, tránh tiếng "tách"
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + STEP_SEC);
}
