import * as THREE from 'three';

const codes = { spade: 'S', heart: 'H', diamond: 'D', club: 'C' };
export const SUITS = Object.keys(codes);
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const loader = new THREE.TextureLoader();
let maxAnisotropy = 1;
export function setMaxAnisotropy(n) {
  maxAnisotropy = n;
}

function loadCard(name) {
  const texture = loader.load(`${import.meta.env.BASE_URL}cards/${name}.svg`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export const createFaceTexture = (rank, suit) => loadCard(rank + codes[suit]);
export const createJokerTexture = (color = 'black') => loadCard('joker-' + color);
export const createBackTexture = () => loadCard('back');
