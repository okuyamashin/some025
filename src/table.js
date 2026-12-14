import * as THREE from 'three';

// 単位はメートル。フェルト面の高さを y = 0 とする。
export const TABLE_RADIUS = 1.0; // フェルト部分の半径
export const SEAT_COUNT = 4;
export const SEAT_DISTANCE = 1.45; // 中心から椅子までの距離

/** 席 i の角度。席0 がカメラ側(+Z)、反時計回りに 1,2,3。 */
export function seatAngle(i) {
  return (i * Math.PI * 2) / SEAT_COUNT;
}

/** 中心からの距離 r にある、席 i 側の点。 */
export function seatPoint(i, r) {
  const a = seatAngle(i);
  return new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r);
}

function makeCanvasTexture(size, draw, repeat = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function feltTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#1f6b3f';
    ctx.fillRect(0, 0, s, s);
    // 細かいノイズで布っぽさを出す
    const img = ctx.getImageData(0, 0, s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 22;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
  }, 4);
}

function woodTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#6b3d1f';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      const y = Math.random() * s;
      ctx.strokeStyle = `rgba(${Math.random() < 0.5 ? '40,20,8' : '140,90,50'},${0.08 + Math.random() * 0.15})`;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 4);
      }
      ctx.stroke();
    }
  }, 2);
}

function floorTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    const n = 8;
    const w = s / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = 38 + Math.random() * 14;
        ctx.fillStyle = `rgb(${v + 14},${v + 6},${v})`;
        ctx.fillRect(i * w, j * w, w, w);
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.strokeRect(i * w, j * w, w, w);
      }
    }
  }, 6);
}

function createChair(woodMat, cushionMat) {
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), cushionMat);
  seat.position.y = -0.3;
  chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.05), woodMat);
  back.position.set(0, -0.03, 0.2);
  chair.add(back);
  const legGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8);
  for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(x, -0.55, z);
    chair.add(leg);
  }
  chair.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return chair;
}

/** テーブル・椅子・床を含むグループを返す。 */
export function createTable(seats = SEAT_COUNT) {
  const group = new THREE.Group();
  group.name = 'table';

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0.05 });
  const feltMat = new THREE.MeshStandardMaterial({ map: feltTexture(), roughness: 0.95 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x7a1f24, roughness: 0.8 });

  // フェルト面（上面が y = 0）
  const felt = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_RADIUS, TABLE_RADIUS, 0.02, 96), feltMat);
  felt.position.y = -0.01;
  felt.receiveShadow = true;
  felt.name = 'felt';
  group.add(felt);

  // 木の縁（クッション部分）
  const rim = new THREE.Mesh(new THREE.TorusGeometry(TABLE_RADIUS + 0.04, 0.05, 20, 96), woodMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.005;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  // 天板の厚み
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_RADIUS + 0.05, TABLE_RADIUS - 0.05, 0.08, 96), woodMat);
  apron.position.y = -0.06;
  apron.castShadow = true;
  group.add(apron);

  // 脚（1本柱 + 台座）
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.62, 24), woodMat);
  column.position.y = -0.41;
  column.castShadow = true;
  group.add(column);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.05, 32), woodMat);
  base.position.y = -0.725;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 床
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.75;
  floor.receiveShadow = true;
  group.add(floor);

  // 椅子（各席）
  for (let i = 0; i < seats; i++) {
    const chair = createChair(woodMat, cushionMat);
    const angle = i * 2 * Math.PI / seats;
    chair.position.set(Math.sin(angle) * SEAT_DISTANCE, 0, Math.cos(angle) * SEAT_DISTANCE);
    chair.rotation.y = angle;
    group.add(chair);
  }

  return { group, felt };
}
