import * as THREE from "three";
import type { GarmentManifestEntry, Product } from "./holler-data";

export interface HeightField {
  H: Float32Array;
  M: Uint8Array;
  w: number;
  h: number;
}

export interface ClothUniforms {
  uLag: { value: THREE.Vector3 };
  uTime: { value: number };
  uLen: { value: number };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed: " + url));
    img.src = url;
  });
}

export async function loadImageCanvas(
  url: string,
  maxWidth = 0
): Promise<HTMLCanvasElement> {
  const img = await loadImage(url);
  const scale = maxWidth && img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: false })!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function makeColorTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function readHeightField(canvas: HTMLCanvasElement): HeightField {
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const H = new Float32Array(w * h);
  const M = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    H[i] = (data[i * 4] * 256 + data[i * 4 + 1]) / 65535;
    M[i] = data[i * 4 + 2] > 127 ? 1 : 0;
  }
  return { H, M, w, h };
}

function sampleHeight(hf: HeightField, x: number, y: number): number {
  const { H, w, h } = hf;
  const cx = Math.min(w - 1.001, Math.max(0, x));
  const cy = Math.min(h - 1.001, Math.max(0, y));
  const x0 = cx | 0;
  const y0 = cy | 0;
  const fx = cx - x0;
  const fy = cy - y0;
  const v00 = H[y0 * w + x0];
  const v10 = H[y0 * w + x0 + 1];
  const v01 = H[(y0 + 1) * w + x0];
  const v11 = H[(y0 + 1) * w + x0 + 1];
  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

export function sampleAlphaGrid(
  canvas: HTMLCanvasElement,
  cols: number,
  rows: number,
  channel = 3
): Float32Array {
  const outCanvas = document.createElement("canvas");
  outCanvas.width = cols;
  outCanvas.height = rows;
  const ctx = outCanvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  let src: HTMLCanvasElement = canvas;
  let sw = canvas.width;
  let sh = canvas.height;
  while (sw / 2 > cols * 1.5) {
    sw = Math.round(sw / 2);
    sh = Math.round(sh / 2);
    const tmp = document.createElement("canvas");
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext("2d")!;
    tctx.imageSmoothingQuality = "high";
    tctx.drawImage(src, 0, 0, sw, sh);
    src = tmp;
  }

  ctx.drawImage(src, 0, 0, cols, rows);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const out = new Float32Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) {
    out[i] = data[i * 4 + channel] / 255;
  }
  return out;
}

export function buildClothMeshGeometry(
  hf: HeightField,
  alphaGrid: Float32Array,
  {
    width,
    height,
    depth,
    back = false,
    gx = 80,
    gy = 104,
    pivotU = 0.5,
  }: {
    width: number;
    height: number;
    depth: number;
    back?: boolean;
    gx?: number;
    gy?: number;
    pivotU?: number;
  }
): THREE.BufferGeometry {
  const cols = gx + 1;
  const rows = gy + 1;
  const threshold = 0.5;
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const gridIdx = new Int32Array(cols * rows).fill(-1);
  const edgeCache = new Map<number, number>();

  const pushVertex = (u: number, v: number, z: number) => {
    pos.push((u - pivotU) * width, -v * height, back ? -z : z);
    uvs.push(u, 1 - v);
    return pos.length / 3 - 1;
  };

  const getGridVertex = (ix: number, iy: number) => {
    const k = iy * cols + ix;
    if (gridIdx[k] < 0) {
      let edgeDist = 3;
      for (let d = 1; d <= 2 && edgeDist === 3; d++) {
        for (let dy = -d; dy <= d && edgeDist === 3; dy++) {
          for (let dx = -d; dx <= d; dx++) {
            const nx = ix + dx;
            const ny = iy + dy;
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || alphaGrid[ny * cols + nx] < threshold) {
              edgeDist = d;
              break;
            }
          }
        }
      }
      const taper = edgeDist === 1 ? 0.62 : edgeDist === 2 ? 0.9 : 1;
      const hVal = sampleHeight(hf, (ix / gx) * (hf.w - 1), (iy / gy) * (hf.h - 1));
      gridIdx[k] = pushVertex(ix / gx, iy / gy, hVal * depth * taper);
    }
    return gridIdx[k];
  };

  const getEdgeVertex = (ax: number, ay: number, bx: number, by: number) => {
    const a = ay * cols + ax;
    const b = by * cols + bx;
    const key = a < b ? a * 2 + (ay === by ? 0 : 1) : b * 2 + (ay === by ? 0 : 1);
    let idx = edgeCache.get(key);
    if (idx === undefined) {
      const va = alphaGrid[a];
      const vb = alphaGrid[b];
      const t = Math.min(0.97, Math.max(0.03, (threshold - va) / (vb - va)));
      idx = pushVertex((ax + (bx - ax) * t) / gx, (ay + (by - ay) * t) / gy, 0);
      edgeCache.set(key, idx);
    }
    return idx;
  };

  const poly: number[] = [];
  for (let iy = 0; iy < gy; iy++) {
    for (let ix = 0; ix < gx; ix++) {
      const corners: [number, number][] = [
        [ix, iy],
        [ix + 1, iy],
        [ix + 1, iy + 1],
        [ix, iy + 1],
      ];
      const inside = corners.map(([cx, cy]) => alphaGrid[cy * cols + cx] >= threshold);
      if (inside[0] || inside[1] || inside[2] || inside[3]) {
        poly.length = 0;
        for (let k = 0; k < 4; k++) {
          const next = (k + 1) % 4;
          if (inside[k]) poly.push(getGridVertex(corners[k][0], corners[k][1]));
          if (inside[k] !== inside[next]) {
            poly.push(getEdgeVertex(corners[k][0], corners[k][1], corners[next][0], corners[next][1]));
          }
        }
        for (let k = 1; k < poly.length - 1; k++) {
          if (back) indices.push(poly[0], poly[k], poly[k + 1]);
          else indices.push(poly[0], poly[k + 1], poly[k]);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const CLOTH_COMMON = `
uniform vec3 uLag;   // x: along the rail, y: across it, z: ripple amount
uniform float uTime;
uniform float uLen;
`;

const CLOTH_BEGIN_VERTEX = `
{
  float drop = clamp(-position.y / uLen, 0.0, 1.0);
  float d2 = drop * drop;
  transformed.x += uLag.x * d2;
  transformed.z += uLag.y * d2;
  float rip = sin(drop * 7.0 - uTime * 5.0 + position.x * 2.5) * uLag.z * d2;
  transformed.z += rip * 0.035;
  transformed.x += cos(drop * 5.0 - uTime * 4.0) * uLag.z * d2 * 0.012;
}
`;

function createClothMaterial(
  map: THREE.Texture,
  {
    roughness = 0.82,
    metalness = 0,
    bump = 0.6,
    length = 1.5,
  }: {
    roughness?: number;
    metalness?: number;
    bump?: number;
    length?: number;
  }
) {
  const uniforms: ClothUniforms = {
    uLag: { value: new THREE.Vector3() },
    uTime: { value: 0 },
    uLen: { value: length },
  };

  const patchShader = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n" + CLOTH_COMMON)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + CLOTH_BEGIN_VERTEX);
  };

  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness,
    metalness,
    bumpMap: map,
    bumpScale: bump,
    envMapIntensity: 1,
  });
  mat.onBeforeCompile = patchShader;
  mat.customProgramCacheKey = () => "cloth";

  const depth = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
  });
  depth.onBeforeCompile = patchShader;
  depth.customProgramCacheKey = () => "cloth-depth";

  return { mat, depth, uniforms };
}

export async function buildGarmentMeshes(
  product: Product,
  entry: GarmentManifestEntry,
  renderer: THREE.WebGLRenderer,
  { small = false, hookDrop = 0.105 }: { small?: boolean; hookDrop?: number } = {}
) {
  const maxW = small ? 512 : 0;
  const [frontC, backC, frontHC, backHC, alphaC] = await Promise.all([
    loadImageCanvas(`/gl/${product.id}-f.webp`, maxW),
    loadImageCanvas(`/gl/${product.id}-b.webp`, maxW),
    loadImageCanvas(`/gl/${product.id}-fh.png`),
    loadImageCanvas(`/gl/${product.id}-bh.png`),
    loadImageCanvas(`/gl/${product.id}-a.png`),
  ]);

  const width = product.w / entry.box.w;
  const height = (4 / 3) * width;
  const len = height * entry.box.h;
  const gx = small ? 66 : 100;
  const gy = small ? 88 : 133;
  const alphaGrid = sampleAlphaGrid(alphaC, gx + 1, gy + 1, 0);

  const meshes: THREE.Mesh[] = [];
  const uniforms: ClothUniforms[] = [];

  for (const [colC, hC, isBack] of [
    [frontC, frontHC, false] as const,
    [backC, backHC, true] as const,
  ]) {
    const cloth = createClothMaterial(makeColorTexture(colC, renderer), {
      roughness: product.rough,
      bump: product.rough < 0.5 ? 0.35 : 0.8,
      length: len,
    });
    const mesh = new THREE.Mesh(
      buildClothMeshGeometry(readHeightField(hC), alphaGrid, {
        width,
        height,
        depth: product.depth,
        back: isBack,
        pivotU: entry.neckX,
        gx,
        gy,
      }),
      cloth.mat
    );
    mesh.customDepthMaterial = cloth.depth;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.y = entry.box.y * height - hookDrop;
    meshes.push(mesh);
    uniforms.push(cloth.uniforms);
  }

  return { meshes, uniforms, len };
}

function edt1D(f: Float32Array, n: number): Float32Array {
  const d = new Float32Array(n);
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] + q * q - (f[r] + r * r)) / (2 * q - 2 * r);
    } while (s <= z[k] && --k >= 0);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    d[q] = (q - r) * (q - r) + f[r];
  }
  return d;
}

function edt2D(mask: Uint8Array, w: number, h: number): Float32Array {
  const dist = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) dist[i] = mask[i] ? 1e12 : 0;
  const col = new Float32Array(h);
  const row = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) col[y] = dist[y * w + x];
    const res = edt1D(col, h);
    for (let y = 0; y < h; y++) dist[y * w + x] = res[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) row[x] = dist[y * w + x];
    const res = edt1D(row, w);
    for (let x = 0; x < w; x++) dist[y * w + x] = Math.sqrt(res[x]);
  }
  return dist;
}

export function buildLetterHeightField(
  canvas: HTMLCanvasElement,
  radius: number
): HeightField {
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const M = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) M[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  const dist = edt2D(M, w, h);
  const raw = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const t = Math.min(dist[i] / radius, 1);
    raw[i] = M[i] ? Math.sqrt(1 - (1 - t) * (1 - t)) : 0;
  }
  const H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h) {
            sum += raw[ny * w + nx];
            count++;
          }
        }
      }
      H[y * w + x] = sum / count;
    }
  }
  return { H, M, w, h };
}

export function makeWallNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 4;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(64, 4);
  for (let x = 0; x < 64; x++) {
    const t = (x + 0.5) / 64;
    let nx = 0;
    if (t < 0.8) nx = Math.cos((t / 0.8) * Math.PI) * -0.85;
    const nz = Math.sqrt(1 - nx * nx);
    for (let y = 0; y < 4; y++) {
      const idx = (y * 64 + x) * 4;
      img.data[idx] = (nx * 0.5 + 0.5) * 255;
      img.data[idx + 1] = 128;
      img.data[idx + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeFloorCheckerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#d9d2e6";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);
  ctx.strokeStyle = "rgba(40,20,80,.16)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);
  ctx.strokeRect(128, 0, 128, 128);
  ctx.strokeRect(0, 128, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeShadowBlobTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 32, 0, 128, 32, 128);
  grad.addColorStop(0, "rgba(0,0,0,.55)");
  grad.addColorStop(0.6, "rgba(0,0,0,.18)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.setTransform(1, 0, 0, 0.25, 0, 24);
  ctx.fillStyle = grad;
  ctx.fillRect(0, -100, 256, 300);
  return new THREE.CanvasTexture(canvas);
}

export function createHangerHookGeometry(): THREE.TubeGeometry {
  const r = 0.034;
  const pts: THREE.Vector3[] = [
    new THREE.Vector3(0, -0.19, 0),
    new THREE.Vector3(0, -0.11, 0),
    new THREE.Vector3(0, -0.07, 0.004),
  ];
  for (let i = 0; i <= 14; i++) {
    const a = -0.32 * Math.PI + (i / 14) * 1.42 * Math.PI;
    pts.push(new THREE.Vector3(0, Math.sin(a) * r, Math.cos(a) * r));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.35),
    48,
    0.0075,
    8,
    false
  );
}

export function createPriceTagTexture(product: Product): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff3df";
  ctx.fillRect(0, 0, 200, 320);
  ctx.fillStyle = "#1a0f2e";
  ctx.beginPath();
  ctx.arc(100, 30, 11, 0, 7);
  ctx.fill();
  ctx.font = '800 30px "Bricolage Grotesque Variable", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("VENZO", 100, 92);
  ctx.fillRect(24, 108, 152, 3);
  ctx.font = '800 96px "Bricolage Grotesque Variable", sans-serif';
  ctx.fillText(product.no, 100, 206);
  ctx.fillRect(24, 226, 152, 3);
  ctx.font = '600 32px "Azeret Mono Variable", monospace';
  ctx.fillText("₹" + product.price.toLocaleString("en-IN"), 100, 276);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
