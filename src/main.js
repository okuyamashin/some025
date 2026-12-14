import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTable, SEAT_COUNT, TABLE_RADIUS } from './table.js';
import { createDeck, shuffle, CARD_T, CARD_W } from './card.js';
import { setMaxAnisotropy } from './cardTextures.js';
import { deckSlot, handSlot, playSlot } from './layout.js';

// ---------- シーン ----------
const container = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);
setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1612);
scene.fog = new THREE.Fog(0x1b1612, 4, 9);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.01, 50);
const HOME_POS = new THREE.Vector3(0, 1.3, 1.6);
const HOME_TARGET = new THREE.Vector3(0, 0, 0.2);
camera.position.copy(HOME_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME_TARGET);
controls.enableDamping = true;
controls.minDistance = 0.3;
controls.maxDistance = 4;
controls.maxPolarAngle = Math.PI * 0.47; // テーブルの下に潜らない
controls.update();

// ---------- 照明 ----------
scene.add(new THREE.HemisphereLight(0xfff2dd, 0x2a1d12, 0.6));

const lamp = new THREE.SpotLight(0xffe2b8, 18, 6, Math.PI / 3.2, 0.5, 1.2);
lamp.position.set(0, 1.6, 0);
lamp.target.position.set(0, 0, 0);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.bias = -0.0001;
lamp.shadow.normalBias = 0.002;
lamp.shadow.camera.near = 0.5;
lamp.shadow.camera.far = 4;
scene.add(lamp, lamp.target);

const fill = new THREE.DirectionalLight(0xbcd0ff, 0.4);
fill.position.set(-2, 3, 2);
scene.add(fill);

// 吊り下げランプの見た目
{
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.18, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2c3a2a, side: THREE.DoubleSide, roughness: 0.6 }),
  );
  shade.position.y = 1.7;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff1d0 }),
  );
  bulb.position.y = 1.63;
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 1.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x111111 }),
  );
  cord.position.y = 2.5;
  scene.add(shade, bulb, cord);
}

// ---------- テーブルとカード ----------
const { group: table, felt } = createTable();
scene.add(table);

const cards = createDeck();
for (const c of cards) scene.add(c.object);

const state = {
  deck: [], // 山札（末尾が一番上）
  hands: Array.from({ length: SEAT_COUNT }, () => []),
  played: 0, // 場に出した枚数（重ね順用）
};

function placeDeckInstantly() {
  state.deck = shuffle([...cards]);
  state.deck.forEach((c, i) => c.set({ ...deckSlot(i), tilt: Math.PI / 2 }));
}
placeDeckInstantly();

function removeFromHands(card) {
  for (const hand of [state.deck, ...state.hands]) {
    const i = hand.indexOf(card);
    if (i >= 0) {
      hand.splice(i, 1);
      return true;
    }
  }
  return false;
}

function layoutHand(seat, opt = {}) {
  const hand = state.hands[seat];
  return Promise.all(hand.map((c, i) => c.moveTo(handSlot(seat, i, hand.length, seat === 0), { duration: 0.3, ...opt })));
}

let busy = false;
async function run(task) {
  if (busy) return;
  busy = true;
  try {
    await task();
  } finally {
    busy = false;
  }
}

async function gather() {
  state.hands.forEach((h) => (h.length = 0));
  state.played = 0;
  state.deck = shuffle([...cards]);
  await Promise.all(state.deck.map((c, i) => c.moveTo(deckSlot(i), { duration: 0.5, delay: i * 0.008 })));
}

async function deal() {
  if (state.deck.length !== cards.length) await gather();
  const jobs = [];
  let seat = 0;
  let n = 0;
  while (state.deck.length) {
    const card = state.deck.pop();
    state.hands[seat].push(card);
    // 配っている途中は一旦その席の手札位置へ
    const hand = state.hands[seat];
    const slot = handSlot(seat, hand.length - 1, 14, false);
    jobs.push(card.moveTo(slot, { duration: 0.35, delay: n * 0.05, lift: 0.04 }));
    seat = (seat + 1) % SEAT_COUNT;
    n++;
  }
  await Promise.all(jobs);
  await Promise.all(state.hands.map((_, s) => layoutHand(s, { duration: 0.4 })));
}

async function playOneEach() {
  const jobs = [];
  for (let s = 0; s < SEAT_COUNT; s++) {
    const hand = state.hands[s];
    if (!hand.length) continue;
    const card = hand.splice(Math.floor(Math.random() * hand.length), 1)[0];
    jobs.push(card.moveTo(playSlot(s, state.played++), { duration: 0.55, delay: s * 0.15, lift: 0.08 }));
    jobs.push(layoutHand(s, { delay: s * 0.15 + 0.2 }));
  }
  await Promise.all(jobs);
}

function resetView() {
  camera.position.copy(HOME_POS);
  controls.target.copy(HOME_TARGET);
  controls.update();
}

document.querySelector('#ui').addEventListener('click', (e) => {
  const action = e.target.dataset?.action;
  if (action === 'deal') run(deal);
  if (action === 'play') run(playOneEach);
  if (action === 'gather') run(gather);
  if (action === 'view') resetView();
});

// ---------- マウス操作（カードのドラッグ・クリックで裏返し） ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
const DRAG_HEIGHT = 0.03;
const cardObjects = cards.map((c) => c.object);

function setPointer(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function pickCard(e) {
  setPointer(e);
  const hit = raycaster.intersectObjects(cardObjects, true)[0];
  return hit?.object.userData.card ?? null;
}

function planePoint(e) {
  setPointer(e);
  return raycaster.ray.intersectPlane(dragPlane, hitPoint) ? hitPoint : null;
}

/** (x, z) にカードを置いたときの高さ：下にあるカードの上に乗せる。 */
function restingY(card, x, z) {
  let top = CARD_T / 2 + 0.0002;
  for (const other of cards) {
    if (other === card) continue;
    const dx = other.state.x - x;
    const dz = other.state.z - z;
    if (dx * dx + dz * dz < (CARD_W * 1.2) ** 2) top = Math.max(top, other.state.y + CARD_T);
  }
  return top;
}

let drag = null; // { card, startX, startY, offsetX, offsetZ, moved }

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || busy) return;
  const card = pickCard(e);
  if (!card) return;
  const p = planePoint(e);
  if (!p) return;
  controls.enabled = false;
  renderer.domElement.setPointerCapture(e.pointerId);
  drag = {
    card,
    startX: e.clientX,
    startY: e.clientY,
    offsetX: card.state.x - p.x,
    offsetZ: card.state.z - p.z,
    moved: false,
  };
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag) {
    renderer.domElement.style.cursor = !busy && pickCard(e) ? 'grab' : '';
    return;
  }
  if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    removeFromHands(drag.card);
    renderer.domElement.style.cursor = 'grabbing';
  }
  const p = planePoint(e);
  if (!p) return;
  let x = p.x + drag.offsetX;
  let z = p.z + drag.offsetZ;
  // テーブルの外に出さない
  const r = Math.hypot(x, z);
  const maxR = TABLE_RADIUS - 0.05;
  if (r > maxR) {
    x *= maxR / r;
    z *= maxR / r;
  }
  drag.card.set({ x, z, y: restingY(drag.card, x, z) + DRAG_HEIGHT });
});

function endDrag(e) {
  if (!drag) return;
  const { card, moved } = drag;
  drag = null;
  controls.enabled = true;
  renderer.domElement.releasePointerCapture?.(e.pointerId);
  renderer.domElement.style.cursor = '';
  if (moved) {
    card.moveTo({ y: restingY(card, card.state.x, card.state.z) }, { duration: 0.15, lift: 0 });
  } else {
    card.flip();
  }
}
renderer.domElement.addEventListener('pointerup', endDrag);
renderer.domElement.addEventListener('pointercancel', endDrag);

// ドラッグ中のホイールでカードを回す
renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    if (!drag?.moved) return;
    e.preventDefault();
    drag.card.set({ heading: drag.card.state.heading - Math.sign(e.deltaY) * 0.15 });
  },
  { passive: false },
);

// ---------- ループ ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  for (const c of cards) c.update(dt);
  controls.update();
  renderer.render(scene, camera);
});

// デバッグ用にコンソールから触れるようにしておく
window.cardTable = { scene, camera, cards, state, deal, gather, playOneEach };
