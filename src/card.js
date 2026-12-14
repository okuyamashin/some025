import * as THREE from 'three';
import { SUITS, RANKS, createFaceTexture, createJokerTexture, createBackTexture } from './cardTextures.js';

// 実寸: 63 x 88 mm
export const CARD_W = 0.063;
export const CARD_H = 0.088;
export const CARD_T = 0.0006; // 厚み（実物より少し厚めにして重なりのちらつきを防ぐ）
const CORNER = 0.004;

export const FACE_UP = -Math.PI / 2; // tilt の値：表が上
export const FACE_DOWN = Math.PI / 2; // tilt の値：裏が上

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// 全カードで共有するジオメトリ
const shape = roundedRectShape(CARD_W, CARD_H, CORNER);
const faceGeo = new THREE.ShapeGeometry(shape, 6);
{
  // ShapeGeometry の UV はシェイプ座標そのままなので 0〜1 に直す
  const pos = faceGeo.attributes.position;
  const uv = faceGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / CARD_W + 0.5, pos.getY(i) / CARD_H + 0.5);
  }
  uv.needsUpdate = true;
}
const edgeGeo = new THREE.ExtrudeGeometry(shape, { depth: CARD_T, bevelEnabled: false, curveSegments: 6 });
edgeGeo.translate(0, 0, -CARD_T / 2);
const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.6 });

let backMat = null;
function getBackMaterial() {
  if (!backMat) backMat = new THREE.MeshStandardMaterial({ map: createBackTexture(), roughness: 0.45 });
  return backMat;
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function shortestAngle(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
}

/**
 * 1枚のカード。
 * 姿勢は (x, y, z) と heading（Y軸回りの向き）と tilt（表裏：FACE_UP / FACE_DOWN）で表す。
 */
export class Card {
  constructor({ rank, suit, faceTexture }) {
    this.rank = rank; // 'A'〜'K'、ジョーカーは 'JOKER'
    this.suit = suit; // 'spade' など、ジョーカーは 'black' / 'red'
    this.id = `${suit}-${rank}`;

    this.object = new THREE.Group();
    this.object.rotation.order = 'YXZ';
    this.object.userData.card = this;

    const front = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTexture, roughness: 0.45 }));
    front.position.z = CARD_T / 2 + 0.00001;
    const back = new THREE.Mesh(faceGeo, getBackMaterial());
    back.rotation.y = Math.PI;
    back.position.z = -CARD_T / 2 - 0.00001;
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    for (const m of [front, back, edge]) {
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.card = this;
      this.object.add(m);
    }

    this.state = { x: 0, y: 0, z: 0, heading: 0, tilt: FACE_DOWN };
    this.tween = null;
    this.apply();
  }

  get faceUp() {
    return this.state.tilt < 0;
  }

  apply() {
    const s = this.state;
    this.object.position.set(s.x, s.y, s.z);
    this.object.rotation.set(s.tilt, s.heading, 0);
  }

  /** アニメーションなしで即座に置く。 */
  set(partial) {
    this.tween = null;
    Object.assign(this.state, partial);
    this.apply();
  }

  /**
   * 目標の姿勢までアニメーションする。
   * @param {object} target x, y, z, heading, faceUp(boolean) の一部
   * @param {object} opt duration(秒), delay(秒), lift(移動中に持ち上げる高さ m)
   * @returns {Promise<void>} 到着で解決
   */
  moveTo(target, { duration = 0.45, delay = 0, lift } = {}) {
    const from = { ...this.state };
    const to = { ...from };
    for (const k of ['x', 'y', 'z']) if (target[k] !== undefined) to[k] = target[k];
    if (target.heading !== undefined) to.heading = shortestAngle(from.heading, target.heading);
    if (target.faceUp !== undefined) to.tilt = target.faceUp ? FACE_UP : FACE_DOWN;
    const flipping = Math.sign(to.tilt) !== Math.sign(from.tilt);
    // 裏返すときはカードの半分以上持ち上げないとテーブルにめり込む
    const arc = lift ?? (flipping ? CARD_H * 0.6 : 0.02);

    if (this.tween) this.tween.resolve();
    return new Promise((resolve) => {
      this.tween = { from, to, arc, duration, elapsed: -delay, resolve };
    });
  }

  /** 表裏を反転する（その場で）。 */
  flip(opt) {
    return this.moveTo({ faceUp: !this.faceUp }, { duration: 0.4, ...opt });
  }

  /** 毎フレーム呼ぶ。 */
  update(dt) {
    const tw = this.tween;
    if (!tw) return;
    tw.elapsed += dt;
    if (tw.elapsed < 0) return;
    const t = Math.min(tw.elapsed / tw.duration, 1);
    const e = easeInOut(t);
    const s = this.state;
    for (const k of ['x', 'y', 'z', 'heading', 'tilt']) {
      s[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
    }
    s.y += Math.sin(Math.PI * t) * tw.arc;
    this.apply();
    if (t >= 1) {
      this.tween = null;
      tw.resolve();
    }
  }
}

/** 52枚 + ジョーカー2枚のデッキを作る。 */
export function createDeck({ jokers = 2 } = {}) {
  const cards = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push(new Card({ rank, suit, faceTexture: createFaceTexture(rank, suit) }));
    }
  }
  const jokerColors = ['black', 'red'];
  for (let i = 0; i < jokers; i++) {
    const color = jokerColors[i % 2];
    cards.push(new Card({ rank: 'JOKER', suit: color, faceTexture: createJokerTexture(color) }));
  }
  return cards;
}

export function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
