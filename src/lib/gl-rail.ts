import * as THREE from "three";
import {
  buildClothMeshGeometry,
  buildGarmentMeshes,
  buildLetterHeightField,
  createHangerHookGeometry,
  createPriceTagTexture,
  makeFloorCheckerTexture,
  makeShadowBlobTexture,
  makeWallNormalTexture,
  sampleAlphaGrid,
  type ClothUniforms,
} from "./gl-garment";
import type { GarmentManifestEntry, Product } from "./holler-data";

const RAIL_Y = 0;
const FLOOR_Y = -2.18;
const WALL_Z = -1.05;
const HOOK_DROP = 0.105;
const REST_ANGLE = THREE.MathUtils.degToRad(54);
const INTRO_OFFSET = 9.5;
const LETTER_COLORS = ["#ff5a12", "#d6f73a", "#fff3df", "#ff5a12", "#d6f73a", "#fff3df"];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const damp = (cur: number, tgt: number, k: number, dt: number) =>
  cur + (tgt - cur) * (1 - Math.exp(-k * dt));

interface RailItem {
  kind: "letter" | "garment";
  base: number;
  root: THREE.Group;
  turn: THREE.Group;
  x: number;
  vx: number;
  th: number;
  vth: number;
  z: number;
  rock: number;
  rockV: number;
  swing: number;
  swingV: number;
  lift: number;
  spin: number;
  spinT: number;
  uniforms: ClothUniforms[] | null;
  seed: number;
  width?: number;
  restTilt?: number;
  lx?: number;
  product?: Product;
  index?: number;
  slot?: number;
  len?: number;
  tag?: THREE.Mesh;
}

export interface RailController {
  products: Product[];
  start: () => void;
  stop: () => void;
  intro: (opts?: { hold?: number; onClothes?: () => void }) => void;
  showClothes: () => void;
  showLetters: () => void;
  select: (slot: number) => void;
  selectById: (id: string) => void;
  step: (delta: number) => void;
  flip: (back?: boolean) => void;
  isBack: () => boolean;
  scroll: (progress: number, velocity: number) => void;
  state: {
    sel: number;
    focus: number;
    phase: string;
  };
  dispose: () => void;
}

export async function createRailScene(
  canvas: HTMLCanvasElement,
  {
    products,
    manifest,
    onFocus = () => {},
    onSelect = () => {},
    onAnchor = () => {},
    onProgress = () => {},
    onBack = () => {},
  }: {
    products: Product[];
    manifest: Record<string, GarmentManifestEntry>;
    onFocus?: (p: Product | null, slot: number) => void;
    onSelect?: (p: Product | null, slot: number) => void;
    onAnchor?: (x: number, y: number) => void;
    onProgress?: (p: number) => void;
    onBack?: (isBack: boolean) => void;
  }
): Promise<RailController> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!renderer.getContext()) throw new Error("no webgl");
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 600;
  const scene = new THREE.Scene();
  const bgColor = new THREE.Color("#a895ff");
  scene.background = bgColor.clone();

  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  const camBase = new THREE.Vector3(0, -0.86, 6.6);
  const lookBase = new THREE.Vector3(0, -0.9, 0);

  const hemi = new THREE.HemisphereLight(0xffffff, bgColor.clone(), 0.8);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.75);
  keyLight.position.set(-3.2, 4.2, 6.5);
  keyLight.target.position.set(0.2, -1, -0.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  Object.assign(keyLight.shadow.camera, {
    left: -8,
    right: 8,
    top: 4,
    bottom: -4,
    near: 1,
    far: 20,
  });
  keyLight.shadow.bias = -0.0009;
  keyLight.shadow.normalBias = 0.05;
  keyLight.shadow.radius = 5;
  scene.add(keyLight, keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.35);
  fillLight.position.set(4, 1.5, 3);
  scene.add(fillLight);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envBox = new THREE.Mesh(
    new THREE.BoxGeometry(20, 12, 20),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: bgColor.clone() })
  );
  envScene.add(envBox);

  const softboxMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 2.4, 2.4),
  });
  for (const [x, y, z, w, h, ry] of [
    [-5, 4, 6, 7, 3, 0.5],
    [6, 3, 5, 4, 5, -0.7],
    [0, 5.9, 0, 9, 2.4, 0],
    [0, 1, 9.5, 12, 1.2, 0],
  ]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), softboxMat);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    panel.rotateY(ry * 0.2);
    envScene.add(panel);
  }

  let envRT: THREE.WebGLRenderTarget | null = null;
  const rebuildEnv = () => {
    (envBox.material as THREE.MeshBasicMaterial).color.set("#a895ff").multiplyScalar(0.9);
    const rt = pmrem.fromScene(envScene, 0.03);
    scene.environment = rt.texture;
    envRT?.dispose();
    envRT = rt;
  };
  scene.environmentIntensity = 0.26;

  const wallNormal = makeWallNormalTexture();
  wallNormal.repeat.set(60 / 0.21, 1);
  const wallMat = new THREE.MeshStandardMaterial({
    color: bgColor.clone(),
    roughness: 0.88,
    normalMap: wallNormal,
    normalScale: new THREE.Vector2(1, 1),
    envMapIntensity: 1,
  });
  const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), wallMat);
  wallMesh.position.set(0, 2.32, WALL_Z);
  wallMesh.receiveShadow = true;

  const floorTex = makeFloorCheckerTexture();
  floorTex.repeat.set(40, 14 / 1.5);
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floorMat = new THREE.MeshStandardMaterial({
    color: bgColor.clone(),
    map: floorTex,
    roughness: 0.3,
    metalness: 0,
    envMapIntensity: 1.6,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, FLOOR_Y, 5.95);
  floorMesh.receiveShadow = true;

  const trimMat = new THREE.MeshStandardMaterial({
    color: bgColor.clone(),
    roughness: 0.5,
    envMapIntensity: 0.5,
  });
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(60, 0.2, 0.05), trimMat);
  skirting.position.set(0, -2.08, -1.025);
  skirting.receiveShadow = true;
  skirting.castShadow = true;

  const dado = new THREE.Mesh(new THREE.BoxGeometry(60, 0.045, 0.035), trimMat);
  dado.position.set(0, 0.62, -1.033);
  dado.castShadow = true;
  scene.add(wallMesh, floorMesh, skirting, dado);

  const floorBlob = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 2.4),
    new THREE.MeshBasicMaterial({
      map: makeShadowBlobTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  floorBlob.rotation.x = -Math.PI / 2;
  floorBlob.position.set(0, -2.176, 0.1);
  scene.add(floorBlob);

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf2f2f5,
    metalness: 1,
    roughness: 0.14,
    envMapIntensity: 4.2,
  });
  const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 60, 20), chromeMat);
  railBar.rotation.z = Math.PI / 2;
  railBar.position.y = RAIL_Y;
  railBar.castShadow = true;
  scene.add(railBar);

  for (const bx of [-13.2, -8.8, -4.4, 0, 4.4, 8.8, 13.2]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 12), chromeMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(bx + 2.2, -0.035, WALL_Z / 2);
    arm.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), chromeMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(bx + 2.2, -0.035, 0);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24), chromeMat);
    flange.rotation.x = Math.PI / 2;
    flange.position.set(bx + 2.2, -0.035, -1.038);
    scene.add(arm, collar, flange);
  }

  const syncRoomColor = () => {
    (scene.background as THREE.Color).copy(bgColor);
    wallMat.color.copy(bgColor);
    floorMat.color.copy(bgColor);
    trimMat.color.copy(bgColor).multiplyScalar(0.86);
    hemi.groundColor.copy(bgColor);
  };
  syncRoomColor();
  rebuildEnv();

  const hookGeo = createHangerHookGeometry();
  const items: RailItem[] = [];
  const hitMeshes: THREE.Mesh[] = [];
  const blockGeo = new THREE.BoxGeometry(0.036, 0.03, 0.036);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const addItem = (kind: "letter" | "garment", base: number): RailItem => {
    const root = new THREE.Group();
    const turn = new THREE.Group();
    root.add(turn);
    const hook = new THREE.Mesh(hookGeo, chromeMat);
    hook.castShadow = true;
    root.add(hook);
    scene.add(root);
    const item: RailItem = {
      kind,
      base,
      root,
      turn,
      x: base + 30,
      vx: 0,
      th: 0,
      vth: 0,
      z: 0,
      rock: 0,
      rockV: 0,
      swing: 0,
      swingV: 0,
      lift: 0,
      spin: 0,
      spinT: 0,
      uniforms: null,
      seed: Math.random() * 10,
    };
    items.push(item);
    return item;
  };

  await document.fonts
    .load('condensed 800 200px "Bricolage Grotesque Variable"')
    .catch(() => {});

  const letterTargetH = 1.14;
  let letterCursor = 0;
  const letterItems: RailItem[] = [];

  "VENZO".split("").forEach((ch, idx) => {
    const c = document.createElement("canvas");
    c.width = 336;
    c.height = 432;
    const ctx = c.getContext("2d")!;
    ctx.font = 'condensed 800 472px "Bricolage Grotesque Variable", "Arial Narrow", sans-serif';
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff";
    const m = ctx.measureText(ch);
    const bw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const bh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const sc = Math.min((c.width - 32) / bw, (c.height - 32) / bh);
    ctx.setTransform(sc, 0, 0, sc, (c.width - bw * sc) / 2 + m.actualBoundingBoxLeft * sc, 16 + m.actualBoundingBoxAscent * sc);
    ctx.fillText(ch, 0, 0);

    const wRatio = (bw * sc) / c.width;
    const meshH = letterTargetH / ((bh * sc) / c.height);
    const meshW = meshH * (c.width / c.height);
    const hf = buildLetterHeightField(c, 46);
    const alphaG = sampleAlphaGrid(c, 65, 83);
    const mat = new THREE.MeshPhysicalMaterial({
      color: LETTER_COLORS[idx],
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 3.2,
    });
    const actualW = meshW * wRatio;
    const item = addItem("letter", 0);
    item.width = actualW;

    for (const isBack of [false, true]) {
      const msh = new THREE.Mesh(
        buildClothMeshGeometry(hf, alphaG, {
          width: meshW,
          height: meshH,
          depth: 0.17,
          back: isBack,
          gx: 64,
          gy: 82,
        }),
        mat
      );
      msh.castShadow = true;
      msh.position.y = (16 / c.height) * meshH - 0.25;
      item.turn.add(msh);
    }

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, actualW * 0.86, 10),
      chromeMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.y = -0.225;
    bar.castShadow = true;
    item.turn.add(bar);

    item.restTilt = (idx % 2 ? 1 : -1) * 0.06;
    item.lx = letterCursor + actualW / 2;
    letterCursor += actualW + 0.07;

    const hit = new THREE.Mesh(new THREE.PlaneGeometry(actualW, 1.34), hitMat);
    hit.position.y = -0.25 - letterTargetH / 2;
    hit.userData.item = item;
    item.turn.add(hit);
    hitMeshes.push(hit);
    letterItems.push(item);
  });

  letterItems.forEach((it) => {
    it.base = (it.lx || 0) - letterCursor / 2 - INTRO_OFFSET;
    it.x = it.base + 30;
  });

  const slotSpacing = 0.5;
  const rawGarments: (RailItem | undefined)[] = [];
  let loadedCount = 0;

  await Promise.all(
    products.map(async (prod, idx) => {
      const entry = manifest[prod.id];
      if (!entry) return;
      const { meshes, uniforms, len } = await buildGarmentMeshes(prod, entry, renderer, {
        small: isSmall,
        hookDrop: HOOK_DROP,
      });
      const item = addItem("garment", 0);
      item.product = prod;
      item.index = idx;
      item.width = prod.w;
      item.len = len;
      item.uniforms = uniforms;
      item.turn.add(...meshes);

      const collarBlock = new THREE.Mesh(
        blockGeo,
        new THREE.MeshStandardMaterial({ color: prod.room, roughness: 0.4 })
      );
      collarBlock.position.y = -0.082;
      item.root.add(collarBlock);

      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.105, 0.168),
        new THREE.MeshStandardMaterial({
          map: createPriceTagTexture(prod),
          roughness: 0.9,
          side: THREE.DoubleSide,
        })
      );
      tag.position.set(prod.w * 0.13, -0.105 - 0.3, prod.depth + 0.035);
      tag.rotation.z = -0.12;
      tag.castShadow = true;
      item.turn.add(tag);
      item.tag = tag;

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(prod.w * 0.94, len, prod.depth * 2),
        hitMat
      );
      hit.position.y = -0.105 - len / 2;
      hit.userData.item = item;
      item.turn.add(hit);
      hitMeshes.push(hit);

      rawGarments[idx] = item;
      onProgress(++loadedCount / products.length);
    })
  );

  const garments = rawGarments.filter(Boolean) as RailItem[];
  const totalG = garments.length;
  garments.forEach((it, idx) => {
    it.slot = idx;
    it.base = (idx - (totalG - 1) / 2) * slotSpacing;
    it.x = it.base + 30 + idx * 0.5;
  });

  const st = {
    rail: 25.5,
    railT: 25.5,
    focus: -1,
    sel: -1,
    phase: "wait",
    pointer: new THREE.Vector2(0, 0),
    ndc: new THREE.Vector2(9, 9),
    drag: null as null | {
      x: number;
      lx: number;
      rail0: number;
      moved: boolean;
      v: number;
      spin0: number;
      touch: boolean;
    },
    scrollP: 0,
    scrollV: 0,
    running: false,
    time: 0,
    portrait: false,
    w: 1,
    h: 1,
    railVel: 0,
    eye: new THREE.Vector2(0, 0),
    introTimer: undefined as ReturnType<typeof setTimeout> | undefined,
    lastLetter: null as RailItem | null,
  };

  const maxRail = () => INTRO_OFFSET;
  const minRail = () => (st.portrait ? -((totalG - 1) / 2) * slotSpacing : 0);
  const pickedTarget = new THREE.Vector3();

  const setFocus = (slot: number) => {
    if (slot !== st.focus) {
      st.focus = slot;
      onFocus(slot >= 0 ? garments[slot].product! : null, slot);
    }
  };

  let bgTween: (() => void) | null = null;
  const tweenBg = (hex: string, sec = 0.9) => {
    const from = bgColor.clone();
    const to = new THREE.Color(hex);
    const t0 = performance.now();
    bgTween = () => {
      const p = clamp((performance.now() - t0) / (sec * 1000), 0, 1);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      bgColor.copy(from).lerp(to, ease);
      syncRoomColor();
      if (p >= 1) bgTween = null;
    };
  };

  const selectSlot = (slot: number, { silent = false }: { silent?: boolean } = {}) => {
    if (slot === st.sel) return;
    const prev = st.sel;
    st.sel = slot;
    if (prev >= 0) garments[prev].spinT = 0;
    onBack(false);
    if (slot >= 0) {
      const g = garments[slot];
      g.spin = g.th;
      g.spinT = 0;
      g.swingV += 1.6;
      tweenBg(g.product!.room);
      setFocus(slot);
    } else {
      tweenBg("#a895ff");
      if (!st.portrait) setFocus(-1);
    }
    if (!silent) onSelect(slot >= 0 ? garments[slot].product! : null, slot);
  };

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    st.w = w;
    st.h = h;
    st.portrait = w / h < 0.9;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const d = st.portrait ? 2.5 : clamp(6.4 * (1.6 / (w / h)) ** 0.55, 5.6, 8.2);
    camera.fov = st.portrait ? 30 : 27;
    camBase.z = st.portrait ? d / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * (w / h)) : d;
    camBase.y = st.portrait ? -0.95 : -0.86;
    lookBase.y = st.portrait ? -0.98 : -0.9;
    camera.updateProjectionMatrix();
    if (st.phase === "clothes" && st.portrait && st.focus < 0) {
      setFocus(Math.floor(totalG / 2));
    }
  };

  const raycaster = new THREE.Raycaster();
  const pickHit = (): RailItem | null => {
    if (st.ndc.x > 5) return null;
    raycaster.setFromCamera(st.ndc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (!hits.length) return null;
    if (st.focus >= 0) {
      const focusedHit = hits.find((h) => h.object.userData.item === garments[st.focus]);
      if (focusedHit) return focusedHit.object.userData.item as RailItem;
    }
    return hits[0].object.userData.item as RailItem;
  };

  const updatePointer = (ev: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    st.ndc.set(
      ((ev.clientX - r.left) / r.width) * 2 - 1,
      -((ev.clientY - r.top) / r.height) * 2 + 1
    );
    st.pointer.copy(st.ndc);
  };

  const onMove = (ev: PointerEvent) => {
    updatePointer(ev);
    if (!st.drag) return;
    const dx = ev.clientX - st.drag.x;
    if (Math.abs(dx) > 6) st.drag.moved = true;
    if (st.sel >= 0) {
      garments[st.sel].spinT = st.drag.spin0 + dx * 0.011;
    } else if (st.drag.moved && st.phase === "clothes") {
      const worldPerPx =
        (2 * camBase.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) /
        st.w;
      st.railT = clamp(st.drag.rail0 + dx * worldPerPx, minRail() - 0.6, maxRail() + 0.6);
      st.drag.v = (ev.clientX - st.drag.lx) * worldPerPx;
      st.drag.lx = ev.clientX;
    }
  };

  const onDown = (ev: PointerEvent) => {
    updatePointer(ev);
    st.drag = {
      x: ev.clientX,
      lx: ev.clientX,
      rail0: st.railT,
      moved: false,
      v: 0,
      spin0: st.sel >= 0 ? garments[st.sel].spinT : 0,
      touch: ev.pointerType === "touch",
    };
    canvas.setPointerCapture?.(ev.pointerId);
  };

  const onUp = (ev: PointerEvent) => {
    const drag = st.drag;
    st.drag = null;
    if (!drag) return;

    if (st.sel >= 0) {
      const g = garments[st.sel];
      if (drag.moved) {
        g.spinT = Math.round(g.spinT / Math.PI) * Math.PI;
      } else {
        updatePointer(ev);
        if (pickHit() === g) {
          g.spinT = (Math.round(g.spinT / Math.PI) + 1) * Math.PI;
        } else {
          selectSlot(-1);
          return;
        }
      }
      onBack(Math.abs(Math.round(g.spinT / Math.PI) % 2) === 1);
      return;
    }

    if (drag.moved) {
      st.railT = clamp(st.railT + drag.v * 9, minRail(), maxRail());
      if (st.portrait) {
        const s = clamp(Math.round(-st.railT / slotSpacing + (totalG - 1) / 2), 0, totalG - 1);
        st.railT = -(s - (totalG - 1) / 2) * slotSpacing;
        setFocus(s);
      }
      return;
    }

    if (st.phase !== "clothes") return;
    updatePointer(ev);
    const hit = pickHit();
    if (hit?.kind === "garment" && hit.slot !== undefined) {
      if (st.portrait && hit.slot !== st.focus) {
        st.railT = -(hit.slot - (totalG - 1) / 2) * slotSpacing;
        setFocus(hit.slot);
      } else {
        selectSlot(hit.slot);
      }
    } else if (hit?.kind === "letter") {
      hit.swingV += 3;
    }
    if (drag.touch) st.ndc.set(9, 9);
  };

  const onLeave = () => {
    st.ndc.set(9, 9);
    st.pointer.set(0, 0);
  };

  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.style.touchAction = "pan-y";

  const projVec = new THREE.Vector3();
  let hoverDelay = 0;
  let lastHoverSlot: number | null = null;
  let rafId = 0;
  let lastT = performance.now();

  const stepFrame = (dt: number) => {
    st.time += dt;
    bgTween?.();

    const prevRail = st.rail;
    st.rail = damp(
      st.rail,
      clamp(st.railT, minRail() - 0.6, maxRail() + 0.6),
      st.phase === "wait" ? 2.6 : 5.5,
      dt
    );
    st.railVel = (st.rail - prevRail) / dt;

    if (st.sel < 0 && st.phase === "clothes" && !st.drag?.moved) {
      const hit = pickHit();
      if (!st.portrait) {
        const slot = hit?.kind === "garment" ? hit.slot! : -1;
        if (slot !== lastHoverSlot) {
          lastHoverSlot = slot;
          hoverDelay = 0;
        }
        hoverDelay += dt;
        if (hoverDelay > (slot < 0 ? 0.22 : 0.06)) setFocus(slot);
      }
      if (hit?.kind === "letter" && hit !== st.lastLetter) {
        hit.swingV += 2.2 * (Math.random() > 0.5 ? 1 : -1);
      }
      st.lastLetter = hit?.kind === "letter" ? hit : null;
      canvas.style.cursor = hit && hit.kind === "garment" ? "pointer" : "grab";
    } else if (st.sel >= 0) {
      canvas.style.cursor = st.drag ? "grabbing" : "ew-resize";
    }

    st.eye.x = damp(st.eye.x, st.pointer.x, 1.6, dt);
    st.eye.y = damp(st.eye.y, st.pointer.y, 1.6, dt);

    const eyeScale = st.sel >= 0 ? 0.4 : 1;
    camera.position.x = damp(camera.position.x, camBase.x + st.eye.x * 0.085 * eyeScale, 2.2, dt);
    camera.position.y = damp(
      camera.position.y,
      camBase.y + st.eye.y * 0.035 * eyeScale + st.scrollP * 0.7,
      2.2,
      dt
    );
    camera.position.z = damp(camera.position.z, camBase.z - st.scrollP * 1.1, 2.2, dt);

    projVec.copy(lookBase);
    projVec.x += st.eye.x * 0.02 * eyeScale;
    projVec.y += st.scrollP * 0.25;
    camera.lookAt(projVec);

    const halfW = camBase.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    if (st.portrait) pickedTarget.set(0, 0.1, camBase.z * 0.42);
    else pickedTarget.set(-halfW * 0.36, 0.1, 1.9);

    const pushGap = st.portrait ? 0.62 : 0.52;
    for (const it of items) {
      let targetX: number;
      let targetTh: number;
      let targetZ = 0;

      if (it.kind === "letter") {
        targetX = it.base + st.rail;
        targetTh = it.restTilt || 0;
      } else {
        targetX = it.base + st.rail;
        const activeSlot = st.sel >= 0 ? st.sel : st.focus;
        if (activeSlot >= 0 && it.slot !== activeSlot) {
          targetX +=
            (it.slot! > activeSlot ? 1 : -1) *
            (st.sel >= 0 ? halfW + 1.3 + Math.abs(it.slot! - activeSlot) * 0.22 : pushGap);
        }
        const faceCam = -Math.atan2(it.x - camera.position.x, camera.position.z);
        targetTh = -REST_ANGLE + faceCam;
        if (it.slot === st.focus && st.sel < 0) {
          targetTh = faceCam * 0.6;
          targetZ = 0.3;
        }
      }

      const isPicked = it.kind === "garment" && it.slot === st.sel;
      it.lift = damp(it.lift, isPicked ? 1 : 0, isPicked ? 4.2 : 5, dt);
      const ax = 70 * (targetX - it.x) - 13.5 * it.vx;
      it.vx += ax * dt;
      it.x += it.vx * dt;
      it.z = damp(it.z, targetZ, 7, dt);

      if (isPicked) {
        it.spin = damp(it.spin, it.spinT, 7, dt);
        targetTh = it.spin;
      }

      const prevTh = it.th;
      if (isPicked) {
        it.th = it.spin;
      } else {
        it.vth += (95 * (targetTh - it.th) - 14 * it.vth) * dt;
        it.th += it.vth * dt;
      }
      const dTh = (it.th - prevTh) / dt;

      it.rockV += (-46 * it.rock - 4.4 * it.rockV - ax * 0.085) * dt;
      it.rock = clamp(it.rock + it.rockV * dt, -0.5, 0.5);

      const breeze =
        Math.sin(st.time * 0.9 + it.seed) * 0.35 +
        Math.sin(st.time * 1.7 + it.seed * 2.3) * 0.2;
      it.swingV +=
        (-30 * it.swing - 2.6 * it.swingV + breeze * 0.5 + st.scrollV * 0.9 - dTh * 0.5) * dt;
      it.swing = clamp(it.swing + it.swingV * dt, -0.45, 0.45);

      const p = it.lift * it.lift * (3 - 2 * it.lift);
      it.root.position.set(
        THREE.MathUtils.lerp(it.x, pickedTarget.x, p),
        THREE.MathUtils.lerp(RAIL_Y, pickedTarget.y, p) + Math.sin(p * Math.PI) * 0.16,
        THREE.MathUtils.lerp(it.z, pickedTarget.z, p)
      );
      it.root.rotation.set(it.swing * (1 - p * 0.6), 0, it.rock);
      it.turn.rotation.y = it.th;

      if (it.tag) {
        it.tag.rotation.z = -0.12 + it.rock * 1.8 + Math.sin(st.time * 1.3 + it.seed) * 0.04;
      }
      if (it.uniforms) {
        const lx = clamp(-it.vx * 0.05, -0.22, 0.22);
        const lz = clamp(-it.swingV * 0.05 - dTh * 0.02, -0.2, 0.2);
        const c = Math.cos(it.th);
        const s = Math.sin(it.th);
        const rip = clamp(
          Math.abs(it.vx) * 0.35 + Math.abs(dTh) * 0.25 + Math.abs(it.swingV) * 0.25,
          0,
          1.4
        );
        for (const u of it.uniforms) {
          u.uLag.value.set(lx * c - lz * s, lx * s + lz * c, rip);
          u.uTime.value = st.time + it.seed;
        }
      }
    }

    if (garments[0]) {
      floorBlob.position.x = (garments[0].x + garments[totalG - 1].x) / 2;
    }

    if (st.focus >= 0 && st.sel < 0) {
      const g = garments[st.focus];
      projVec
        .set(g.root.position.x, -0.105 - (g.len || 1) - 0.12, g.root.position.z)
        .project(camera);
      onAnchor((projVec.x * 0.5 + 0.5) * st.w, (-projVec.y * 0.5 + 0.5) * st.h);
    }

    st.scrollV = damp(st.scrollV, 0, 6, dt);
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.034, (now - lastT) / 1000);
    lastT = now;
    stepFrame(dt);
  };

  resize();
  camera.position.copy(camBase).add(new THREE.Vector3(0, 0.3, -1.6));
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const api: RailController = {
    products: garments.map((g) => g.product!),
    start() {
      if (!st.running) {
        st.running = true;
        lastT = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    },
    stop() {
      st.running = false;
      cancelAnimationFrame(rafId);
    },
    intro({ hold = 1500, onClothes } = {}) {
      st.phase = "letters";
      st.railT = INTRO_OFFSET;
      st.introTimer = setTimeout(() => {
        if (st.phase === "letters") {
          api.showClothes();
          onClothes?.();
        }
      }, 1500 + hold);
    },
    showClothes() {
      clearTimeout(st.introTimer);
      st.phase = "clothes";
      st.railT = st.portrait
        ? -(Math.floor(totalG / 2) - (totalG - 1) / 2) * slotSpacing
        : 0;
      if (st.portrait) {
        setTimeout(() => setFocus(Math.floor(totalG / 2)), 900);
      }
    },
    showLetters() {
      st.railT = INTRO_OFFSET;
      selectSlot(-1);
      setFocus(-1);
    },
    select(slot: number) {
      if (st.phase !== "clothes") api.showClothes();
      selectSlot(slot);
    },
    selectById(id: string) {
      const idx = garments.findIndex((g) => g.product?.id === id);
      if (idx >= 0) api.select(idx);
    },
    step(delta: number) {
      if (st.sel >= 0) selectSlot((st.sel + delta + totalG) % totalG);
    },
    flip(back?: boolean) {
      if (st.sel < 0) return;
      const g = garments[st.sel];
      const n = Math.round(g.spinT / Math.PI);
      const cur = Math.abs(n % 2) === 1;
      if (back === undefined || back !== cur) {
        g.spinT = (n + 1) * Math.PI;
        onBack(!cur);
      }
    },
    isBack() {
      if (st.sel < 0) return false;
      return Math.abs(Math.round(garments[st.sel].spinT / Math.PI) % 2) === 1;
    },
    scroll(progress: number, velocity: number) {
      st.scrollP = progress;
      st.scrollV = clamp(st.scrollV + velocity, -3, 3);
    },
    state: st,
    dispose() {
      api.stop();
      ro.disconnect();
      clearTimeout(st.introTimer);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose?.();
        if (m.material) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => {
            (mat as THREE.MeshStandardMaterial).map?.dispose?.();
            mat.dispose?.();
          });
        }
      });
      envRT?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };

  return api;
}
