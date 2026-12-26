import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CONES } from "./choreography";

const CHALK = 0xf6f4ec;
const HALF_X = 52.5;
const HALF_Z = 34;
export const GOAL_HALF = 3.66;
export const GOAL_HEIGHT = 2.44;

export function canvasTexture(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d")!);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function pitch(group: THREE.Group) {
  const flat = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => {
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  // Mown stripes with a fine blade texture, one plane.
  const grass = canvasTexture(1024, 1024, (g) => {
    g.fillStyle = "#2f8f4c";
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = "#27823f";
    g.fillRect(512, 0, 512, 1024);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = Math.random() > 0.5 ? "#ffffff0d" : "#0423120f";
      g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 5 + Math.random() * 7);
    }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(150 / 10.5, 110 / 10.5);
  // Line a stripe edge up with the halfway line.
  grass.offset.x = -75 / 10.5;
  flat(
    new THREE.PlaneGeometry(150, 110),
    new THREE.MeshLambertMaterial({ map: grass }),
    0,
  );

  const lines: THREE.BufferGeometry[] = [];
  const w = 0.12;
  const bar = (x: number, z: number, lx: number, lz: number) =>
    lines.push(new THREE.PlaneGeometry(lx, lz).translate(x, -z, 0));
  const arc = (x: number, z: number, r: number, from = 0, len = Math.PI * 2) =>
    lines.push(
      new THREE.RingGeometry(r - w / 2, r + w / 2, 96, 1, from, len).translate(x, -z, 0),
    );
  bar(0, 0, w, HALF_Z * 2);
  for (const s of [-1, 1]) {
    bar(s * HALF_X, 0, w, HALF_Z * 2 + w);
    bar(0, s * HALF_Z, HALF_X * 2, w);
    for (const [depth, half] of [
      [16.5, 20.16],
      [5.5, 9.16],
    ]) {
      bar(s * (HALF_X - depth), 0, w, half * 2 + w);
      bar(s * (HALF_X - depth / 2), half, depth, w);
      bar(s * (HALF_X - depth / 2), -half, depth, w);
    }
    lines.push(new THREE.CircleGeometry(0.16, 24).translate(s * 41.5, 0, 0));
    const a = Math.acos(5.5 / 9.15);
    arc(s * 41.5, 0, 9.15, s > 0 ? Math.PI - a : -a, a * 2);
  }
  arc(0, 0, 9.15);
  lines.push(new THREE.CircleGeometry(0.16, 24));
  flat(mergeGeometries(lines)!, new THREE.MeshLambertMaterial({ color: CHALK }), 0.012);
}

/** Pitch lettering that only shows during its own part of the story. */
export type Paint = { mesh: THREE.Mesh; from: number; to: number };
/** Words painted on the grass, readable from a camera at `azimuth`. */
function pitchPaint(
  group: THREE.Group,
  font: string,
  text: string,
  x: number,
  z: number,
  width: number,
  azimuth: number,
  from: number,
  to: number,
): Paint {
  const map = canvasTexture(1024, 256, (g) => {
    g.fillStyle = "#f6f4ec";
    g.textAlign = "center";
    g.textBaseline = "middle";
    let size = 230;
    do g.font = `800 ${(size -= 6)}px ${font}`;
    while (g.measureText(text).width > 1000);
    g.fillText(text, 512, 138);
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width / 4).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0.88, depthWrite: false }),
  );
  mesh.position.set(x, 0.016, z);
  mesh.rotation.y = Math.PI / 2 - (azimuth * Math.PI) / 180;
  mesh.receiveShadow = true;
  group.add(mesh);
  return { mesh, from, to };
}

export type Goal = { net: THREE.Mesh };
function goal(group: THREE.Group, side: 1 | -1): Goal {
  const g = new THREE.Group();
  g.position.x = side * HALF_X;
  if (side < 0) g.rotation.y = Math.PI;
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const post = (len: number) => new THREE.CylinderGeometry(0.06, 0.06, len, 12);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const m = new THREE.Mesh(post(GOAL_HEIGHT), white);
    m.position.set(0, GOAL_HEIGHT / 2, z);
    m.castShadow = true;
    g.add(m);
  }
  const bar = new THREE.Mesh(post(GOAL_HALF * 2 + 0.12), white);
  bar.rotation.x = Math.PI / 2;
  bar.position.y = GOAL_HEIGHT;
  bar.castShadow = true;
  g.add(bar);

  const mesh = canvasTexture(64, 64, (c) => {
    c.strokeStyle = "#ffffff";
    c.lineWidth = 5;
    c.strokeRect(0, 0, 64, 64);
  });
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  const netMaterial = (u: number, v: number) => {
    const map = mesh.clone();
    map.repeat.set(u, v);
    return new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  };
  const depth = 2;
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(GOAL_HALF * 2, GOAL_HEIGHT, 24, 10),
    netMaterial(36, 12),
  );
  net.rotation.y = -Math.PI / 2;
  net.position.set(depth, GOAL_HEIGHT / 2, 0);
  g.add(net);
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(depth, GOAL_HALF * 2).rotateX(-Math.PI / 2),
    netMaterial(10, 36),
  );
  roof.position.set(depth / 2, GOAL_HEIGHT, 0);
  g.add(roof);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(depth, GOAL_HEIGHT), netMaterial(10, 12));
    m.position.set(depth / 2, GOAL_HEIGHT / 2, z);
    g.add(m);
  }
  group.add(g);
  return { net };
}

/** Pitchside hoardings double as the skills list. */
const HOARDINGS = [
  "TypeScript",
  "Next.js",
  "React",
  "Node.js",
  "PostgreSQL",
  "Prisma",
  "WebSockets",
  "Docker",
];
function hoardings(group: THREE.Group, font: string) {
  const map = canvasTexture(4096, 128, (g) => {
    const cell = 4096 / HOARDINGS.length;
    HOARDINGS.forEach((word, i) => {
      g.fillStyle = i % 2 ? "#f6f4ec" : "#2743d8";
      g.fillRect(i * cell, 0, cell, 128);
      g.fillStyle = i % 2 ? "#2743d8" : "#f6f4ec";
      g.font = `800 76px ${font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(word, (i + 0.5) * cell, 68, cell - 40);
    });
  });
  map.wrapS = THREE.RepeatWrapping;
  const side = (length: number, x: number, z: number, turn: number) => {
    const m = map.clone();
    m.repeat.x = Math.round(length / 38);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(length, 1.1),
      new THREE.MeshLambertMaterial({ map: m, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: 0.25 }),
    );
    face.position.set(x, 0.58, z);
    face.rotation.y = turn;
    group.add(face);
  };
  side(114, 0, -38.5, 0);
  side(114, 0, 38.5, Math.PI);
  side(77, 57, 0, -Math.PI / 2);
  side(77, -57, 0, Math.PI / 2);
}

const ROWS = 13;
const RISE = 0.78;
const TREAD = 1.05;
/** Seat pitch: larger numbers mean fewer spectators. */
function stands(group: THREE.Group, spacing: number) {
  const concrete = new THREE.MeshLambertMaterial({ color: 0x8d9aa8 });
  const roofing = new THREE.MeshLambertMaterial({ color: 0xe9ebe6, side: THREE.DoubleSide });
  const seats: { x: number; y: number; z: number; turn: number }[] = [];
  const stand = (length: number, x: number, z: number, turn: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    const steps: THREE.BufferGeometry[] = [];
    for (let r = 0; r < ROWS; r++) {
      const h = 1.1 + r * RISE;
      steps.push(new THREE.BoxGeometry(length, h, TREAD).translate(0, h / 2, -r * TREAD));
    }
    g.add(new THREE.Mesh(mergeGeometries(steps)!, concrete));
    const deep = ROWS * TREAD;
    const top = 1.1 + ROWS * RISE;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(length, top + 6, 0.5), concrete);
    wall.position.set(0, (top + 6) / 2, -deep);
    g.add(wall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 2, 0.4, deep), roofing);
    roof.position.set(0, top + 6.2, -deep / 2);
    roof.rotation.x = -0.1;
    g.add(roof);
    group.add(g);
    g.updateMatrixWorld();
    const p = new THREE.Vector3();
    for (let r = 0; r < ROWS; r++)
      for (let s = -length / 2 + 0.6; s < length / 2; s += spacing) {
        if (Math.random() < 0.07) continue;
        p.set(s + (Math.random() - 0.5) * 0.15, 1.1 + r * RISE, -r * TREAD + 0.1);
        p.applyMatrix4(g.matrixWorld);
        seats.push({ x: p.x, y: p.y, z: p.z, turn });
      }
  };
  stand(112, 0, -42, 0);
  stand(112, 0, 42, Math.PI);
  stand(74, 61, 0, -Math.PI / 2);
  stand(74, -61, 0, Math.PI / 2);

  const strip = (g: THREE.BufferGeometry, tint: number) => {
    const out = g.index ? g.toNonIndexed() : g;
    out.deleteAttribute("uv");
    const n = out.getAttribute("position").count;
    out.setAttribute("tint", new THREE.BufferAttribute(new Float32Array(n).fill(tint), 1));
    return out;
  };
  const fan = mergeGeometries([
    strip(new THREE.BoxGeometry(0.46, 0.72, 0.3).translate(0, 0.36, 0), 1),
    strip(new THREE.IcosahedronGeometry(0.17, 0).translate(0, 0.9, 0), 0),
  ])!;
  const uniforms = { uTime: { value: 0 }, uJoy: { value: 0 } };
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float tint;\nuniform float uTime;\nuniform float uJoy;",
      )
      .replace(
        "#include <color_vertex>",
        // Heads take a skin tone; bodies keep the shirt colour.
        `#include <color_vertex>
         vColor.rgb = mix(vec3(.42,.24,.14), vColor.rgb, tint);`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vec3 seat = instanceMatrix[3].xyz;
         float r = fract(sin(dot(seat.xz, vec2(12.9898,78.233))) * 43758.5);
         float hop = abs(sin(uTime * (2.2 + r * 1.6 + uJoy * 4.) + r * 6.28));
         transformed.y += hop * (.04 + uJoy * .45);`,
      );
  };
  const crowd = new THREE.InstancedMesh(fan, material, seats.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const shirts = [0x2743d8, 0x2743d8, 0x2743d8, 0x4b66f0, 0xf6f4ec, 0xf6f4ec, 0x1a2a80, 0xf2c230].map(
    (c) => new THREE.Color(c),
  );
  seats.forEach((s, i) => {
    q.setFromAxisAngle(up, s.turn);
    crowd.setMatrixAt(i, m.compose(new THREE.Vector3(s.x, s.y, s.z), q, one));
    crowd.setColorAt(i, shirts[Math.floor(Math.random() * shirts.length)]);
  });
  crowd.frustumCulled = false;
  group.add(crowd);
  return uniforms;
}

function floodlights(group: THREE.Group) {
  const steel = new THREE.MeshLambertMaterial({ color: 0x5b6673 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const halo = new THREE.SpriteMaterial({
    map: canvasTexture(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "#ffffffcc");
      r.addColorStop(0.25, "#dbe6ff55");
      r.addColorStop(1, "#dbe6ff00");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }),
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  for (const x of [-66, 66])
    for (const z of [-47, 47]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 32, 8), steel);
      mast.position.set(x, 16, z);
      const head = new THREE.Group();
      head.position.set(x, 33, z);
      head.lookAt(0, 0, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.5), steel));
      for (let i = 0; i < 12; i++) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16), lamp);
        l.position.set(((i % 4) - 1.5) * 2.1, (Math.floor(i / 4) - 1) * 1.55, 0.3);
        head.add(l);
      }
      const glow = new THREE.Sprite(halo);
      glow.position.set(x * 0.98, 33, z * 0.98);
      glow.scale.setScalar(34);
      group.add(mast, head, glow);
    }
  return { lamp, halo };
}

function cones(group: THREE.Group) {
  const profile = [
    [0.2, 0],
    [0.2, 0.03],
    [0.13, 0.04],
    [0.035, 0.36],
    [0, 0.36],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(profile, 18);
  const m = new THREE.MeshLambertMaterial({ color: 0xff7a1a });
  for (const [x, z] of CONES) {
    const cone = new THREE.Mesh(g, m);
    cone.position.set(x, 0, z);
    cone.scale.setScalar(1.2);
    cone.castShadow = true;
    group.add(cone);
  }
}

export function buildStadium(font: string, spacing: number) {
  const group = new THREE.Group();
  pitch(group);
  goal(group, -1);
  const target = goal(group, 1);
  hoardings(group, font);
  const crowd = stands(group, spacing);
  const lights = floodlights(group);
  cones(group);
  const paint = [
    pitchPaint(group, font, "2022", -33.5, -19.6, 7, 70, 0.85, 2.1),
    pitchPaint(group, font, "#6094", -12, -6.9, 4.4, 104, 2.02, 3),
    pitchPaint(group, font, "#117", 3, -6.9, 4.4, 104, 2.26, 3),
    pitchPaint(group, font, "#115", -3.4, -24.6, 4.4, 110, 2.46, 3),
    pitchPaint(group, font, "Hong Kong", 32, -15.6, 9, 100, 9.15, 10.05),
    pitchPaint(group, font, "1 Dec", 20.6, -6.4, 5, 112, 10, 10.9),
  ];
  return { group, crowd, lights, paint, net: target.net };
}

/** Classic 32-panel ball, drawn as a Voronoi of the panel centres. */
export function ballTexture() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const pent: THREE.Vector3[] = [];
  const hex: THREE.Vector3[] = [];
  for (const a of [-1, 1])
    for (const b of [-phi, phi])
      pent.push(
        new THREE.Vector3(0, a, b),
        new THREE.Vector3(a, b, 0),
        new THREE.Vector3(b, 0, a),
      );
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      for (const c of [-1, 1]) hex.push(new THREE.Vector3(a, b, c));
      hex.push(
        new THREE.Vector3(0, a / phi, b * phi),
        new THREE.Vector3(a / phi, b * phi, 0),
        new THREE.Vector3(a * phi, 0, b / phi),
      );
    }
  [...pent, ...hex].forEach((v) => v.normalize());
  const W = 512;
  const H = 256;
  return canvasTexture(W, H, (g) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = (x / W) * Math.PI * 2;
        const v = (y / H) * Math.PI;
        const px = -Math.cos(u) * Math.sin(v);
        const py = Math.cos(v);
        const pz = Math.sin(u) * Math.sin(v);
        let best = -1;
        let second = -1;
        let dark = false;
        const test = (list: THREE.Vector3[], shrink: number, isPent: boolean) => {
          for (const c of list) {
            const d = c.x * px + c.y * py + c.z * pz - shrink;
            if (d > best) {
              second = best;
              best = d;
              dark = isPent;
            } else if (d > second) second = d;
          }
        };
        test(pent, 0.012, true);
        test(hex, 0, false);
        const i = (y * W + x) * 4;
        const seam = best - second < 0.014;
        const tone = dark ? 28 : seam ? 120 : 250;
        img.data[i] = tone;
        img.data[i + 1] = tone;
        img.data[i + 2] = tone + (dark ? 12 : 0);
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
}
