import * as THREE from "three";
import { steady } from "./files";

/**
 * Player bodies: realistic human meshes built from MakeHuman's public-domain
 * data (see public/match/CREDITS.txt), packed into one small binary.
 */
export type Model = {
  joints: THREE.Vector3[];
  parents: number[];
  skin: THREE.BufferGeometry;
  kit: THREE.BufferGeometry;
  hair: THREE.BufferGeometry;
  skinMap: THREE.Texture;
  hairMap: THREE.Texture;
};
export type ModelName = "hero" | "a" | "b" | "c";
export type Squad = {
  models: Record<ModelName, Model>;
  /** Cloth folds, and a mask of the collar, cuffs and stripes. */
  shade: HTMLImageElement;
  trim: HTMLImageElement;
  /** The same folds, for the light to catch. */
  relief: THREE.Texture;
};

type Slice = [offset: number, length: number];
type PartHeader = Record<"pos" | "nrm" | "uv" | "ji" | "jw" | "idx", Slice>;
type Header = {
  parents: number[];
  models: Record<
    ModelName,
    { joints: number[][]; parts: Record<"skin" | "kit" | "hair", PartHeader> }
  >;
};

const NAMES: ModelName[] = ["hero", "a", "b", "c"];
const METRES = 1 / 8000;

function unpack(buffer: ArrayBuffer, base: number, part: PartHeader) {
  const g = new THREE.BufferGeometry();
  const packed = new Int16Array(buffer, base + part.pos[0], part.pos[1]);
  const position = new Float32Array(packed.length);
  for (let i = 0; i < packed.length; i++) position[i] = packed[i] * METRES;
  const count = packed.length / 3;
  const small = new Int8Array(buffer, base + part.nrm[0], part.nrm[1]);
  // Four bytes per normal keeps the GPU's reads aligned.
  const normal = new Int8Array(count * 4);
  for (let i = 0; i < count; i++)
    for (let d = 0; d < 3; d++) normal[i * 4 + d] = small[i * 3 + d];
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
  g.setAttribute(
    "uv",
    new THREE.BufferAttribute(new Uint16Array(buffer, base + part.uv[0], part.uv[1]), 2, true),
  );
  g.setAttribute(
    "skinIndex",
    new THREE.BufferAttribute(new Uint8Array(buffer, base + part.ji[0], part.ji[1]), 4),
  );
  g.setAttribute(
    "skinWeight",
    new THREE.BufferAttribute(new Uint8Array(buffer, base + part.jw[0], part.jw[1]), 4, true),
  );
  g.setIndex(
    new THREE.BufferAttribute(new Uint16Array(buffer, base + part.idx[0], part.idx[1]), 1),
  );
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2);
  return g;
}

export async function loadSquad(base = "/match"): Promise<Squad> {
  const textures = new THREE.TextureLoader();
  const images = new THREE.ImageLoader();
  const picture = async (name: string) => {
    const map = await steady(`${base}/${name}.webp`, (url) => textures.loadAsync(url));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  const [buffer, shade, trim, skins, hairs] = await Promise.all([
    steady(`${base}/squad.bin`, async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`squad.bin: ${r.status}`);
      return r.arrayBuffer();
    }),
    steady(`${base}/kit-shade.webp`, (url) => images.loadAsync(url)),
    steady(`${base}/kit-trim.webp`, (url) => images.loadAsync(url)),
    Promise.all(NAMES.map((n) => picture(`${n}-skin`))),
    Promise.all(NAMES.map((n) => picture(`${n}-hair`))),
  ]);
  const size = new DataView(buffer).getUint32(0, true);
  const header: Header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, size)),
  );
  const start = 4 + size;
  const models = Object.fromEntries(
    NAMES.map((name, i) => {
      const { joints, parts } = header.models[name];
      const model: Model = {
        joints: joints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        parents: header.parents,
        skin: unpack(buffer, start, parts.skin),
        kit: unpack(buffer, start, parts.kit),
        hair: unpack(buffer, start, parts.hair),
        skinMap: skins[i],
        hairMap: hairs[i],
      };
      return [name, model];
    }),
  ) as Record<ModelName, Model>;
  const relief = new THREE.Texture(shade as HTMLImageElement);
  relief.needsUpdate = true;
  return {
    models,
    shade: shade as HTMLImageElement,
    trim: trim as HTMLImageElement,
    relief,
  };
}

/* ---------- Kits ---------- */

export type KitDesign = {
  shirt: string;
  /** Second shirt tone, used for the front and back pattern. */
  pattern: string;
  style: "sash" | "stripes" | "plain";
  shorts: string;
  socks: string;
  trim: string;
  boots: string;
  ink: string;
};

/* Where the bake put each garment on the texture, in decimetres on the body. */
const SHIRT = { left: -3.8, right: 3.8, bottom: 0.9, top: 7.65 };
const FRONT = { top: 0.002, bottom: 0.333 };
const BACK = { top: 0.336, bottom: 0.665 };

export function kitTexture(
  squad: Squad,
  font: string,
  design: KitDesign,
  number: string,
  name: string | undefined,
  size: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = color;
    g.fillRect(x * size, y * size, w * size, h * size);
  };
  fill(design.shirt, 0, 0, 1, 0.667);
  fill(design.shorts, 0, 0.667, 1, 0.205);
  fill(design.socks, 0, 0.872, 0.24, 0.128);
  fill(design.boots, 0.24, 0.872, 0.76, 0.128);

  /** Draw on the shirt in centimetres, origin at `x`, `y` decimetres. */
  const onShirt = (
    panel: { top: number; bottom: number },
    x: number,
    y: number,
    draw: () => void,
  ) => {
    const sx = (size * 0.996) / (SHIRT.right - SHIRT.left);
    const sy = (size * (panel.bottom - panel.top)) / (SHIRT.top - SHIRT.bottom);
    g.save();
    g.beginPath();
    g.rect(0, panel.top * size, size, (panel.bottom - panel.top) * size);
    g.clip();
    g.setTransform(
      sx / 10,
      0,
      0,
      sy / 10,
      size * 0.002 + (x - SHIRT.left) * sx,
      panel.top * size + (SHIRT.top - y) * sy,
    );
    draw();
    g.restore();
  };
  for (const panel of [FRONT, BACK]) {
    if (design.style === "stripes")
      onShirt(panel, 0, 7.6, () => {
        g.fillStyle = design.pattern;
        for (let x = -36; x < 36; x += 7) g.fillRect(x, 0, 3.4, 80);
      });
    if (design.style === "sash" && panel === FRONT)
      onShirt(panel, 0, 7.6, () => {
        g.fillStyle = design.pattern;
        g.beginPath();
        g.moveTo(-20, 0);
        g.lineTo(-7, 0);
        g.lineTo(22, 62);
        g.lineTo(9, 62);
        g.fill();
      });
  }

  // Collar, cuffs, side panels and sock bands.
  const mask = document.createElement("canvas");
  mask.width = mask.height = size;
  const m = mask.getContext("2d")!;
  m.drawImage(squad.trim, 0, 0, size, size);
  m.globalCompositeOperation = "source-in";
  m.fillStyle = design.trim;
  m.fillRect(0, 0, size, size);
  g.drawImage(mask, 0, 0);

  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = design.ink;
  onShirt(BACK, 0, 2.95, () => {
    g.font = `800 32px ${font}`;
    g.fillText(number, 0, 0, 27);
  });
  if (name)
    onShirt(BACK, 0, 5.75, () => {
      g.font = `800 7.4px ${font}`;
      g.fillText(name, 0, 0, 30);
    });
  onShirt(FRONT, -0.72, 4.85, () => {
    g.font = `800 10px ${font}`;
    g.fillText(number, 0, 0, 11);
  });
  // A plain shield where the club badge goes.
  onShirt(FRONT, 0.75, 5.6, () => {
    g.beginPath();
    g.moveTo(-3, 0);
    g.lineTo(3, 0);
    g.lineTo(3, 4);
    g.quadraticCurveTo(2.6, 6.6, 0, 7.8);
    g.quadraticCurveTo(-2.6, 6.6, -3, 4);
    g.fill();
  });

  g.globalCompositeOperation = "multiply";
  g.drawImage(squad.shade, 0, 0, size, size);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
