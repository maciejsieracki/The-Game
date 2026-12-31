// Reference data of the revolt sprite of a city (R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230).
// Bundled and run by gen_sprite.mjs in headless Chromium (real 2D canvas, no WebGL).
//
// The values are read from the real `CityRenderer.sync` of the pin (`render/cities.ts:494`,
// `_syncRevolt` `:815-831`) over `getRevolt`; nothing here is typed in by hand but the inputs.
import * as THREE from 'three';
import { CityRenderer } from './render/cities';

/** Inputs, also read back by tests/cities_revolt_web.rs. `hidden` = fog (`isVisible`). */
const CITIES = [
  { id: '11', q: 0, r: 0, terrain: 'laka', ownerId: 0, population: 10, era: 2, civ: 'rzym', revolt: true, hidden: false },
  { id: '12', q: 1, r: 0, terrain: 'wzgorza', ownerId: 1, population: 4, era: 1, civ: 'grecja', revolt: true, hidden: false },
  { id: '13', q: 2, r: 0, terrain: 'laka', ownerId: 2, population: 7, era: 2, civ: 'egipt', revolt: false, hidden: false },
  { id: '14', q: 3, r: 0, terrain: 'rownina', ownerId: 0, population: 2, era: 1, civ: 'grecja', revolt: true, hidden: true },
];

/** The `fillText` calls on the 64 × 64 canvas of `_revoltTexture` (`cities.ts:791-804`). */
const glyphCalls: unknown[] = [];
const fillText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (text: string, x: number, y: number) {
  if (text === '\u{1F525}') {
    const c = this.canvas;
    glyphCalls.push({ width: c.width, height: c.height, font: this.font, textAlign: this.textAlign,
      textBaseline: this.textBaseline, fillStyle: this.fillStyle, codePoint: text.codePointAt(0), x, y });
  }
  fillText.call(this, text, x, y);
};

(window as any).__RUN = () => {
  const hexes: Record<string, unknown> = {};
  for (const c of CITIES) hexes[`${c.q},${c.r}`] = { coords: { q: c.q, r: c.r }, terenBazowy: c.terrain };
  const scene = new THREE.Scene();
  const renderer = new CityRenderer(scene, { hexes, szerokoscQ: 4, wysokoscR: 1 } as any);
  const byOwner = (o: number) => CITIES.find((c) => c.ownerId === o)!;
  const byId = (id: string) => CITIES.find((c) => c.id === id)!;
  renderer.sync(CITIES as any, {
    getEra: (o: number) => byOwner(o).era,
    getCiv: (o: number) => byOwner(o).civ as any,
    getRevolt: (id: string) => byId(id).revolt,
    isVisible: (c: any) => !byId(c.id).hidden,
    playerOwnerId: 0,
  } as any);
  scene.updateMatrixWorld(true);
  const column = (m: THREE.Matrix4, k: number) => Math.hypot(m.elements[k], m.elements[k + 1], m.elements[k + 2]);
  const sprite = (s: THREE.Sprite) => {
    const m = s.material;
    const at = new THREE.Vector3().setFromMatrixPosition(s.matrixWorld);
    const map = m.map as THREE.Texture;
    return {
      position: s.position.toArray(), scale: s.scale.toArray(), center: s.center.toArray(),
      worldPosition: at.toArray(), worldScale: [column(s.matrixWorld, 0), column(s.matrixWorld, 4)],
      renderOrder: s.renderOrder, groupRenderOrder: s.parent!.renderOrder, groupVisible: s.parent!.visible,
      material: {
        type: m.type, transparent: m.transparent, depthTest: m.depthTest, depthWrite: m.depthWrite,
        opacity: m.opacity, color: m.color.getHex(), toneMapped: m.toneMapped, fog: m.fog,
        sizeAttenuation: m.sizeAttenuation, rotation: m.rotation,
      },
      texture: {
        width: (map.image as HTMLCanvasElement).width, height: (map.image as HTMLCanvasElement).height,
        colorSpace: map.colorSpace, flipY: map.flipY, generateMipmaps: map.generateMipmaps,
        mipmapMinFilter: map.minFilter === THREE.LinearMipmapLinearFilter,
      },
    };
  };
  const sprites = (renderer as any).revoltSprites as Map<string, THREE.Sprite>;
  const badges = (renderer as any).statSprites as Map<string, THREE.Sprite>;
  return {
    canvasCalls: glyphCalls,
    cities: CITIES.map((c) => {
      const s = sprites.get(c.id);
      const b = badges.get(c.id);
      return { ...c, sprite: s ? sprite(s) : null,
        badge: b ? { renderOrder: b.renderOrder, depthTest: b.material.depthTest, positionY: b.position.y } : null };
    }),
  };
};
