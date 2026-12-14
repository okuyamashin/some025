import { CARD_T } from './card.js';
import { seatAngle, SEAT_COUNT } from './table.js';

// カードを置く場所（山札・各席の手札・場）の座標計算。

const BASE_Y = CARD_T / 2 + 0.0002;
const HAND_DISTANCE = 0.72; // 中心から手札までの距離
const HAND_SPACING = 0.03; // 手札の間隔
const PILE_DISTANCE = 0.22; // 場に出したカードの中心からの距離

/** 山札の n 番目（下から）の位置。 */
export function deckSlot(index) {
  return { x: 0, y: BASE_Y + index * CARD_T, z: 0, heading: 0, faceUp: false };
}

/**
 * 席 seat の手札 count 枚中 index 番目の位置。
 * 手札は席の前に横一列（少し弧）に並べる。
 */
export function handSlot(seat, index, count, faceUp) {
  const a = seatAngle(seat);
  const offset = (index - (count - 1) / 2) * HAND_SPACING;
  const curve = offset * offset * 0.6; // 両端ほど少し奥へ
  // 席から見た右方向 (cos a, -sin a)、席方向 (sin a, cos a)
  const r = HAND_DISTANCE - curve;
  return {
    x: Math.sin(a) * r + Math.cos(a) * offset,
    y: BASE_Y + index * CARD_T,
    z: Math.cos(a) * r - Math.sin(a) * offset,
    heading: a - offset * 0.9, // 扇状に少し傾ける
    faceUp,
  };
}

/** 席 seat が場に出したカードの位置。stackIndex で少しずつ重ねる。 */
export function playSlot(seat, stackIndex) {
  const a = seatAngle(seat);
  const jitter = () => (Math.random() - 0.5) * 0.02;
  return {
    x: Math.sin(a) * PILE_DISTANCE + jitter(),
    y: BASE_Y + stackIndex * CARD_T,
    z: Math.cos(a) * PILE_DISTANCE + jitter(),
    heading: a + (Math.random() - 0.5) * 0.4,
    faceUp: true,
  };
}

export { SEAT_COUNT };
