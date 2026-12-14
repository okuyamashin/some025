import * as THREE from 'three';

// カードの絵柄を Canvas で描いてテクスチャにする（画像素材は使わない）。

export const SUITS = ['spade', 'heart', 'diamond', 'club'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const SUIT_CHAR = { spade: '♠', heart: '♥', diamond: '♦', club: '♣' };
const TEXT_VS = '︎'; // 絵文字ではなく文字として描かせる
const RED = '#c8102e';
const BLACK = '#141414';

const W = 360;
const H = 504; // 63 x 88 mm の比率
const RADIUS = 22;
const FONT = '"Georgia", "Times New Roman", serif';

let maxAnisotropy = 1;
export function setMaxAnisotropy(n) {
  maxAnisotropy = n;
}

function suitColor(suit) {
  return suit === 'heart' || suit === 'diamond' ? RED : BLACK;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function newCanvas() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
}

function toTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawSuit(ctx, suit, x, y, size, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.rotate(Math.PI);
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(SUIT_CHAR[suit] + TEXT_VS, 0, 0);
  ctx.restore();
}

function drawIndex(ctx, rank, suit) {
  // 左上と右下（180度回転）にランクとマーク
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) {
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
    }
    ctx.fillStyle = suitColor(suit);
    ctx.font = `bold ${rank === '10' ? 40 : 46}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rank, 34, 42);
    drawSuit(ctx, suit, 34, 84, 34);
    ctx.restore();
  }
}

// 数札のマーク配置（0〜1 の相対座標）。flip は下半分で逆さにする印。
const COL = { L: 0.3, C: 0.5, R: 0.7 };
const PIPS = {
  2: [['C', 0.2], ['C', 0.8]],
  3: [['C', 0.2], ['C', 0.5], ['C', 0.8]],
  4: [['L', 0.2], ['R', 0.2], ['L', 0.8], ['R', 0.8]],
  5: [['L', 0.2], ['R', 0.2], ['C', 0.5], ['L', 0.8], ['R', 0.8]],
  6: [['L', 0.2], ['R', 0.2], ['L', 0.5], ['R', 0.5], ['L', 0.8], ['R', 0.8]],
  7: [['L', 0.2], ['R', 0.2], ['C', 0.35], ['L', 0.5], ['R', 0.5], ['L', 0.8], ['R', 0.8]],
  8: [['L', 0.2], ['R', 0.2], ['C', 0.35], ['L', 0.5], ['R', 0.5], ['C', 0.65], ['L', 0.8], ['R', 0.8]],
  9: [['L', 0.2], ['R', 0.2], ['L', 0.4], ['R', 0.4], ['C', 0.5], ['L', 0.6], ['R', 0.6], ['L', 0.8], ['R', 0.8]],
  10: [['L', 0.2], ['R', 0.2], ['C', 0.3], ['L', 0.4], ['R', 0.4], ['L', 0.6], ['R', 0.6], ['C', 0.7], ['L', 0.8], ['R', 0.8]],
};

function drawFaceBase(ctx) {
  ctx.fillStyle = '#fbfaf5';
  roundRect(ctx, 0, 0, W, H, RADIUS);
  ctx.fill();
  ctx.strokeStyle = '#d8d4c8';
  ctx.lineWidth = 3;
  roundRect(ctx, 1.5, 1.5, W - 3, H - 3, RADIUS);
  ctx.stroke();
}

function drawCourt(ctx, rank, suit) {
  // 絵札は枠＋大きな文字＋マークのシンプルなデザイン
  const color = suitColor(suit);
  const x = 72, y = 70, w = W - 144, h = H - 140;
  ctx.fillStyle = suit === 'heart' || suit === 'diamond' ? '#fbe9e9' : '#eceef4';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 8);
  ctx.stroke();

  ctx.fillStyle = color;
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) {
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
    }
    ctx.font = `bold 96px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rank, W / 2, H / 2 - 70);
    drawSuit(ctx, suit, W / 2 - 52, H / 2 - 70, 40);
    drawSuit(ctx, suit, W / 2 + 52, H / 2 - 70, 40);
    ctx.restore();
  }
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 20, H / 2);
  ctx.lineTo(x + w - 20, H / 2);
  ctx.stroke();
}

export function createFaceTexture(rank, suit) {
  const canvas = newCanvas();
  const ctx = canvas.getContext('2d');
  drawFaceBase(ctx);
  drawIndex(ctx, rank, suit);
  ctx.fillStyle = suitColor(suit);

  if (rank === 'A') {
    drawSuit(ctx, suit, W / 2, H / 2, suit === 'spade' ? 200 : 150);
  } else if (rank === 'J' || rank === 'Q' || rank === 'K') {
    drawCourt(ctx, rank, suit);
  } else {
    const pipSize = 66;
    const top = 60, bottom = H - 60;
    for (const [col, ry] of PIPS[Number(rank)]) {
      const x = COL[col] * W;
      const y = top + ry * (bottom - top);
      drawSuit(ctx, suit, x, y, pipSize, ry > 0.5);
    }
  }
  return toTexture(canvas);
}

export function createJokerTexture(color = 'black') {
  const canvas = newCanvas();
  const ctx = canvas.getContext('2d');
  drawFaceBase(ctx);
  const c = color === 'red' ? RED : BLACK;
  ctx.fillStyle = c;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // 縦書きの JOKER インデックス
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) {
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
    }
    ctx.font = `bold 28px ${FONT}`;
    'JOKER'.split('').forEach((ch, i) => ctx.fillText(ch, 30, 40 + i * 30));
    ctx.restore();
  }
  // 中央に星
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 110 : 45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('JOKER', W / 2, H / 2 + 160);
  return toTexture(canvas);
}

export function createBackTexture() {
  const canvas = newCanvas();
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbfaf5';
  roundRect(ctx, 0, 0, W, H, RADIUS);
  ctx.fill();

  const m = 18;
  ctx.fillStyle = '#1d3461';
  roundRect(ctx, m, m, W - m * 2, H - m * 2, 12);
  ctx.fill();

  // ひし形の格子模様
  ctx.save();
  roundRect(ctx, m + 8, m + 8, W - m * 2 - 16, H - m * 2 - 16, 8);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  const step = 24;
  for (let i = -H; i < W + H; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, H);
    ctx.lineTo(i + H, 0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#d9b75b';
  ctx.lineWidth = 3;
  roundRect(ctx, m + 8, m + 8, W - m * 2 - 16, H - m * 2 - 16, 8);
  ctx.stroke();

  // 中央のメダリオン
  ctx.fillStyle = '#1d3461';
  ctx.beginPath();
  ctx.ellipse(W / 2, H / 2, 64, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d9b75b';
  drawSuit(ctx, 'spade', W / 2, H / 2 - 30, 44);
  drawSuit(ctx, 'heart', W / 2 - 28, H / 2 + 8, 36);
  drawSuit(ctx, 'diamond', W / 2 + 28, H / 2 + 8, 36);
  drawSuit(ctx, 'club', W / 2, H / 2 + 44, 40);

  return toTexture(canvas);
}
