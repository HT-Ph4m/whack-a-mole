const KEY = 'whack.highScore';

/** Đọc high score. Dữ liệu trong localStorage không đáng tin: rác, âm, hoặc bị chặn → 0. */
export function loadHighScore(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 0 ? n : 0;
  } catch {
    return 0; // Safari private mode / site data bị chặn: getItem ném lỗi
  }
}

/** Lưu high score. Không lưu được thì bỏ qua — game vẫn chạy bình thường. */
export function saveHighScore(score: number): void {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    // hết dung lượng hoặc bị chặn: không làm gì
  }
}
