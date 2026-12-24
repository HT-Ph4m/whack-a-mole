import { MOLE_KINDS, type Config, type Mole, type MoleKind } from './types.ts';

// Chọn loại mole theo trọng số. `rng` trả về số trong [0, 1), ví dụ Math.random.
export function pickKind(weights: Config['weights'], rng: () => number): MoleKind {
  const total = MOLE_KINDS.reduce((sum, kind) => sum + weights[kind], 0);
  let r = rng() * total;
  for (const kind of MOLE_KINDS) {
    if (r < weights[kind]) return kind;
    r -= weights[kind];
  }
  return MOLE_KINDS[MOLE_KINDS.length - 1]; // lưới an toàn cho sai số số thực
}

// Chọn ngẫu nhiên một hố trống. Trả về null nếu mọi hố đều đã có mole. 
export function pickFreeHole(holes: readonly (Mole | null)[], rng: () => number): number | null {
  const free: number[] = [];
  holes.forEach((mole, i) => {
    if (mole === null) free.push(i);
  });
  if (free.length === 0) return null;
  return free[Math.floor(rng() * free.length)];
}
