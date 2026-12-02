import * as THREE from "three";
import {
  buildGarmentMeshes,
  createHangerHookGeometry,
  makeFloorCheckerTexture,
  makeShadowBlobTexture,
  makeWallNormalTexture,
} from "./gl-garment";
import type { GarmentManifestEntry, Product } from "./holler-data";

const FLOOR_Y = -2.18;
const WALL_Z = -1.05;
const HOOK_DROP = 0.105;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const damp = (cur: number, tgt: number, k: number, dt: number) =>
  cur + (tgt - cur) * (1 - Math.exp(-k * dt));

export interface StageController {
  start: () => void;
  stop: () => void;
  flip: () => void;
  scroll: (p: number) => void;
  dispose: () => void;
}

export async function createProductStageScene(
  canvas: HTMLCanvasElement,
  {
    product,
    manifest,
    onBack = () => {},
    onReady = () => {},
  }: {
    product: Product;
    manifest: Record<string, GarmentManifestEntry>;
    onBack?: (isBack: boolean) => void;
    onReady?: () => void;
  }
): Promise<StageController> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!renderer.getContext()) throw new Error("no webgl");
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 600;
  const roomCol = new THREE.Color(product.room);
  const scene = new THREE.Scene();
  scene.background = roomCol.clone();

  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, roomCol.clone(), 0.8));

  const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.75);
  keyLight.position.set(-3.2, 4.2, 6.5);
  keyLight.target.position.set(0.2, -1, -0.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  Object.assign(keyLight.shadow.camera, {
    left: -4,
    right: 4,
    top: 3,
    bottom: -3.4,
    near: 1,
    far: 20,
  });
  keyLight.shadow.bias = -0.0009;
  keyLight.shadow.normalBias = 0.05;

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.35);
  fillLight.position.set(4, 1.5, 3);
  scene.add(keyLight, keyLight.target, fillLight);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(20, 12, 20),
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        color: roomCol.clone().multiplyScalar(0.9),
      })
    )
  );
  const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) });
  for (const [x, y, z, w, h] of [
    [-5, 4, 6, 7, 3],
    [6, 3, 5, 4, 5],
    [0, 5.9, 0, 9, 2.4],
  ]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), panelMat);
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    envScene.add(p);
  }
  const envRT = pmrem.fromScene(envScene, 0.03);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.26;

  const wallNorm = makeWallNormalTexture();
  wallNorm.repeat.set(40 / 0.21, 1);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 9),
    new THREE.MeshStandardMaterial({
      color: roomCol,
      roughness: 0.88,
      normalMap: wallNorm,
    })
  );
  wall.position.set(0, 2.32, WALL_Z);
  wall.receiveShadow = true;

  const floorTex = makeFloorCheckerTexture();
  floorTex.repeat.set(40 / 1.5, 14 / 1.5);
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 14),
    new THREE.MeshStandardMaterial({
      color: roomCol,
      map: floorTex,
      roughness: 0.3,
      envMapIntensity: 1.6,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR_Y, 5.95);
  floor.receiveShadow = true;

  const trimMat = new THREE.MeshStandardMaterial({
    color: roomCol.clone().multiplyScalar(0.86),
    roughness: 0.5,
  });
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(40, 0.2, 0.05), trimMat);
  skirting.position.set(0, -2.08, -1.025);
  skirting.receiveShadow = true;

  const dado = new THREE.Mesh(new THREE.BoxGeometry(40, 0.045, 0.035), trimMat);
  dado.position.set(0, 0.62, -1.033);
  dado.castShadow = true;

  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 1.5),
    new THREE.MeshBasicMaterial({
      map: makeShadowBlobTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0, -2.176, 0.1);

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xf2f2f5,
    metalness: 1,
    roughness: 0.14,
    envMapIntensity: 4.2,
  });
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 40, 20), chrome);
  rail.rotation.z = Math.PI / 2;
  rail.castShadow = true;

  scene.add(wall, floor, skirting, dado, blob, rail);

  const root = new THREE.Group();
  const turn = new THREE.Group();
  root.add(turn);
  const hook = new THREE.Mesh(createHangerHookGeometry(), chrome);
  hook.castShadow = true;
  root.add(hook);

  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.03, 0.036),
    new THREE.MeshStandardMaterial({ color: 0x1a0f2e, roughness: 0.4 })
  );
  collar.position.y = -0.082;
  root.add(collar);
  scene.add(root);

  const { meshes, uniforms, len } = await buildGarmentMeshes(product, manifest[product.id], renderer, {
    small: isSmall,
    hookDrop: HOOK_DROP,
  });
  turn.add(...meshes);

  const st = {
    w: 1,
    h: 1,
    portrait: false,
    spin: -0.9,
    spinT: 0,
    drag: null as null | { x: number; lx: number; spin0: number; moved: boolean; v: number },
    swing: 0.3,
    swingV: 0,
    time: 0,
    eye: new THREE.Vector2(),
    pointer: new THREE.Vector2(),
    scrollP: 0,
    shift: 0,
    running: false,
  };

  const camBase = new THREE.Vector3(0, -0.92, 5.1);
  const lookBase = new THREE.Vector3(0, -0.95, 0);

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    st.w = w;
    st.h = h;
    st.portrait = w / h < 0.9;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = st.portrait ? 30 : 27;
    const d = (len + 0.75) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camBase.z = st.portrait
      ? Math.max(d * 1.28, 1.5 / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * camera.aspect))
      : d * 1.12;
    const midY = -(HOOK_DROP + len) / 2;
    camBase.y = midY - (st.portrait ? 0.24 : 0.08);
    lookBase.y = camBase.y - 0.03;
    st.shift = st.portrait
      ? 0
      : camBase.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 0.3;
    camera.updateProjectionMatrix();
  };

  const isBack = () => Math.abs(Math.round(st.spinT / Math.PI) % 2) === 1;

  const updatePointer = (ev: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    st.pointer.set(
      ((ev.clientX - r.left) / r.width) * 2 - 1,
      -((ev.clientY - r.top) / r.height) * 2 + 1
    );
  };

  const onMove = (ev: PointerEvent) => {
    updatePointer(ev);
    if (!st.drag) return;
    const dx = ev.clientX - st.drag.x;
    if (Math.abs(dx) > 5) st.drag.moved = true;
    if (st.drag.moved) {
      st.spinT = st.drag.spin0 + dx * 0.011;
      st.drag.v = ev.clientX - st.drag.lx;
      st.drag.lx = ev.clientX;
    }
  };

  const onDown = (ev: PointerEvent) => {
    st.drag = { x: ev.clientX, lx: ev.clientX, spin0: st.spinT, moved: false, v: 0 };
    canvas.setPointerCapture?.(ev.pointerId);
  };

  const onUp = () => {
    const d = st.drag;
    st.drag = null;
    if (!d) return;
    if (d.moved) {
      st.spinT = Math.round((st.spinT + d.v * 0.05) / Math.PI) * Math.PI;
    } else {
      st.spinT = (Math.round(st.spinT / Math.PI) + 1) * Math.PI;
    }
    st.swingV += 0.8;
    onBack(isBack());
  };

  const onLeave = () => st.pointer.set(0, 0);

  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";

  const lookTarget = new THREE.Vector3();
  let rafId = 0;
  let lastT = performance.now();

  const stepFrame = (dt: number) => {
    st.time += dt;
    st.eye.x = damp(st.eye.x, st.pointer.x, 1.6, dt);
    st.eye.y = damp(st.eye.y, st.pointer.y, 1.6, dt);
    camera.position.set(
      camBase.x + st.shift + st.eye.x * 0.07,
      camBase.y + st.eye.y * 0.03 + st.scrollP * 0.5,
      camBase.z - st.scrollP * 0.7
    );
    lookTarget.copy(lookBase);
    lookTarget.x += st.shift + st.eye.x * 0.015;
    lookTarget.y += st.scrollP * 0.2;
    camera.lookAt(lookTarget);

    const prevSpin = st.spin;
    st.spin = damp(st.spin, st.spinT, st.drag ? 14 : 5, dt);
    const dSpin = (st.spin - prevSpin) / dt;
    const breeze = Math.sin(st.time * 0.9) * 0.35 + Math.sin(st.time * 1.7 + 2) * 0.2;
    st.swingV += (-30 * st.swing - 2.6 * st.swingV + breeze * 0.5 - dSpin * 0.35) * dt;
    st.swing = clamp(st.swing + st.swingV * dt, -0.4, 0.4);

    root.rotation.x = st.swing;
    turn.rotation.y = st.spin + Math.sin(st.time * 0.5) * 0.05;

    const lag = clamp(-st.swingV * 0.05 - dSpin * 0.02, -0.2, 0.2);
    const c = Math.cos(st.spin);
    const s = Math.sin(st.spin);
    const rip = clamp(Math.abs(dSpin) * 0.25 + Math.abs(st.swingV) * 0.25, 0, 1.4);
    for (const u of uniforms) {
      u.uLag.value.set(-lag * s, lag * c, rip);
      u.uTime.value = st.time;
    }
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.034, (now - lastT) / 1000);
    lastT = now;
    stepFrame(dt);
  };

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  onReady();

  return {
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
    flip() {
      st.spinT = (Math.round(st.spinT / Math.PI) + 1) * Math.PI;
      st.swingV += 0.8;
      onBack(isBack());
    },
    scroll(p: number) {
      st.scrollP = p;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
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
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
