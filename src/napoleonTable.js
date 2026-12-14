import * as THREE from 'three';
import { createTable } from './table.js';
import { createDeck, FACE_UP, FACE_DOWN } from './card.js';
import { setMaxAnisotropy } from './cardTextures.js';

const angle = p => -p * 2 * Math.PI / 5;
function slot(p, radius, offset = 0, layer = 0) {
  const a = angle(p);
  return {
    x: radius * Math.sin(a) + offset * Math.cos(a),
    z: radius * Math.cos(a) - offset * Math.sin(a),
    y: .002 + .0015 * layer, heading: a, faceUp: true,
  };
}

export function napoleonTable(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.prepend(renderer.domElement);
  setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43, 1, .1, 10);
  const {group, felt} = createTable(5);
  felt.material.color.set(0xa0c9c2);
  const lamp = new THREE.DirectionalLight(0xfff5df, 1.65);
  lamp.position.set(-2, 4, 1);
  scene.add(group, lamp, new THREE.HemisphereLight(0xfffaf0, 0xffdfc5, 1.65));
  const deck = createDeck({jokers:1});
  const models = new Map();
  for (const card of deck) {
    const key = card.rank === 'JOKER' ? 'JK' : card.suit[0].toUpperCase() +
      ({A:14,K:13,Q:12,J:11}[card.rank] ?? card.rank);
    models.set(key,card);
    card.object.scale.setScalar(1.55);
    scene.add(card.object);
  }
  let active = false, won, frame, last;
  function labels() {
    host.querySelectorAll('.seat').forEach((el,p) => {
      const {x,z} = slot(p, p === 2 || p === 3 ? 1.115 : .994);
      const v = new THREE.Vector3(x,0,z).project(camera);
      el.style.left = Math.max(10,Math.min(90,50+50*v.x))+'%';
      el.style.top = Math.max(5,Math.min(94,50-50*v.y))+'%';
    });
  }
  function resize() {
    camera.aspect = host.clientWidth / host.clientHeight;
    const d = Math.max(2.61, 2.86 / camera.aspect);
    camera.position.set(0,d*.89,d*.46+.15);
    camera.lookAt(0,0,.15);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(host.clientWidth,host.clientHeight,false);
    if (active) labels();
  }
  new ResizeObserver(resize).observe(host);
  function tick(now) {
    const dt = Math.min(.15,(now-last)/1000);
    last = now;
    for (const c of deck) if(c.object.visible) c.update(dt);
    renderer.render(scene,camera);
    frame = requestAnimationFrame(tick);
  }
  function stop() {
    active = false;
    cancelAnimationFrame(frame);
    host.classList.remove('playing');
  }
  function place(c,target,time=0,lift=0) {
    const card = models.get(c.id);
    card.object.visible = true;
    if (time && !card.tween && card.faceUp === target.faceUp && card.state.x === target.x && card.state.z === target.z && card.state.y === target.y) return;
    if (time) {
      // 裏返す札だけ、回転中に角が卓面に潜らない高さを確保する。
      const clearance = card.faceUp === target.faceUp ? lift : .075;
      return card.moveTo(target,{duration:time,lift:clearance});
    }
    card.set({...target,tilt:target.faceUp?FACE_UP:FACE_DOWN});
  }
  function arrangeHand(hand,p,reveal,time=0) {
    hand.forEach((c,i) => {
      const x = (i-(hand.length-1)/2)*(p === 0 ? .079 : .065);
      const pos=slot(p,.78-x*x*.45,x,i);
      pos.heading-=x*.7;
      pos.faceUp = !p || reveal;
      place(c,pos,time);
    });
  }
  function hands(all,reveal) {
    all.forEach((hand,p) => arrangeHand(hand,p,reveal));
  }
  function start(all,reveal) {
    stop();
    active=true;
    won=all.map(()=>[]);
    host.classList.add('playing');
    for (const c of deck) c.object.visible=false;
    resize();
    hands(all,reveal);
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  function play(p,c,remaining,reveal,speed) {
    arrangeHand(remaining,p,reveal,.19*speed);
    const pos=slot(p,.188);
    pos.heading=0;
    place(c,pos,.4*speed,.022);
  }
  function collect(plays,p,isPic,speed) {
    const pile=won[p];
    const fresh=plays.map(x=>x.c).filter(isPic);
    pile.push(...fresh);
    // Keep the corners readable even when one seat takes all twenty.
    if (fresh.length) pile.forEach((c,i)=>{
      const row=Math.floor(i/10);
      const count=Math.min(10,pile.length-row*10);
      const x=(i%10-(count-1)/2)*Math.min(.098,.37/Math.max(1,count-1));
      const pos=slot(p,row ? .565 : .407,x,i);
      place(c,pos,.48*speed,fresh.includes(c) ? .022 : 0);
    });
    for(const {c} of plays) if(!isPic(c)){
      const pos=slot(1,2.8);
      pos.faceUp=false;
      place(c,pos,.45*speed);
    }
  }
  function clear(plays,isPic) {
    for(const {c} of plays) if(!isPic(c)) models.get(c.id).object.visible=false;
  }
  return {start,stop,play,collect,clear,labels,hands};
}
