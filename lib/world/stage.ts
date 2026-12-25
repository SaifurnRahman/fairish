import {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping,
  Object3D, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator, Raycaster, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bus, CAMS, type Cam } from "./bus";
import { BASE, Cloth } from "./cloth";
import { lawn, press } from "./grass";
import { model } from "./model";

const img = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = no; i.src = src; });
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t: number) => t * t * (3 - 2 * t);
const FLOOR = BASE + 0.0112;
type Thing = { id: string; o: Group; at: { wide: number[]; tall: number[] }; r: number; y: number; v: number; s: number; on: boolean; wait: number; hit: boolean };
// x, z and turn on the open blanket, in metres
const PLACES: Record<string, { wide: number[]; tall: number[]; r: number; top: number }> = {
  bag: { wide: [0.3, -0.38, -0.1], tall: [-0.28, -0.62, 0.12], r: 0.2, top: 0.5 },
  tee: { wide: [-0.47, 0.13, 0.05], tall: [-0.16, 0.36, 0.05], r: 0.3, top: 0.05 },
  flask: { wide: [0.7, -0.2, 0], tall: [0.24, -0.55, 0], r: 0.05, top: 0.3 },
  mug: { wide: [0.58, 0.02, 0.5], tall: [0.36, -0.3, 0.5], r: 0.05, top: 0.1 },
  plates: { wide: [0.4, 0.35, 0], tall: [0.46, 0.12, 0], r: 0.13, top: 0.06 },
};

export async function start(canvas: HTMLCanvasElement, opts: { reduced: boolean; onReady: () => void; onFail: () => void }) {
  const small = Math.min(innerWidth, innerHeight) < 640; let R: WebGLRenderer;
  try { R = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false }); } catch { opts.onFail(); return () => {}; }
  const cap = R.capabilities; if (cap.maxVertexTextures < 1 || !cap.isWebGL2) { R.dispose(); opts.onFail(); return () => {}; }
  // sharp on small windows, a little softer on huge ones, so the number of pixels stays sane
  const most = small ? 1.7 : 1.75; let ease2 = 1; const sharp = () => Math.max(0.75, Math.min(devicePixelRatio || 1, most, Math.sqrt((small ? 1.1e6 : 1.7e6) / Math.max(1, canvas.clientWidth * canvas.clientHeight))) * ease2); let dpr = sharp();
  R.outputColorSpace = SRGBColorSpace; R.toneMapping = NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = PCFShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  const scene = new Scene(), cam = new PerspectiveCamera(33, 1, 0.08, 60), haze = new Color("#93A977"); scene.background = haze; scene.fog = new Fog(haze, 7, 30);

  { const im = await img("/world/park.webp"), tx = new Texture(im); tx.colorSpace = SRGBColorSpace; tx.wrapS = RepeatWrapping; tx.repeat.set(3, 1); tx.needsUpdate = true; const c = new Mesh(new CylinderGeometry(25, 25, 9, 48, 1, true), new MeshBasicMaterial({ map: tx, side: BackSide, fog: false, toneMapped: false })); c.position.y = 4.1; scene.add(c); }

  // a bright grey sky for the steel and the enamel to mirror
  const sky = new Scene(); sky.add(new Mesh(new SphereGeometry(10, 32, 24), new ShaderMaterial({ side: BackSide, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(vec3(.62,.70,.76),vec3(.95,.98,1.),smoothstep(0.,.7,h));c=mix(vec3(.09,.15,.05),c,smoothstep(-.03,.04,h));float s=smoothstep(.72,.98,dot(normalize(p),normalize(vec3(-.55,.75,.45))));gl_FragColor=vec4(c*1.05+vec3(1.,.95,.86)*s*2.6,1.);}" })));
  const pm = new PMREMGenerator(R); scene.environment = pm.fromScene(sky, 0.02).texture; scene.environmentIntensity = 0.4; pm.dispose();
  scene.add(new HemisphereLight("#EAF3FF", "#6F8747", 0.5));
  const sun = new DirectionalLight("#FFF0D6", 3.35); sun.position.set(-3.1, 3.5, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 0.5, far: 10 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.006; sun.shadow.radius = 3; scene.add(sun, sun.target);

  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const glb = (n: string) => model(n).then((b) => loader.parseAsync(b, "")).then((g) => g.scene as unknown as Group);
  const tex = async (n: string, srgb = true, rep = false) => { const t = new Texture(await img(`/world/${n}.webp`)); if (srgb) t.colorSpace = SRGBColorSpace; if (rep) t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = Math.min(8, cap.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  let dead = false;
  const [check, label, weave, teeMap, teeN, gBag, gFlask, gMug, gPlate, gStrap, gTee] = await Promise.all([tex("check", true, true), tex("label"), tex("weave-n", false, true), tex(small ? "tee-sm" : "tee"), tex("tee-n", false), glb("bag"), glb("flask"), glb("mug"), glb("plate"), glb("strap"), glb("tee")]);

  // ---- lawn and blanket
  const count = small ? 15000 : 40000, lamp = (c: string, i: number) => new Color(c).multiplyScalar(i), { blades, ground, mask, u: wind, thin } = lawn(count, small, { sky: lamp("#EAF3FF", 0.5).add(lamp("#F6F9FF", 1.78)), earth: lamp("#6F8747", 0.5).add(lamp("#F6F9FF", 1.78)), sun: lamp("#FFF0D6", 3.35), dir: sun.position.clone().normalize() }); scene.add(ground, blades);
  let tall = innerWidth / innerHeight < 0.86; const make = () => { const c = new Cloth(tall ? 1.4 : 2, tall ? 2 : 1.4, check, !small); scene.add(c.mesh); return c; };
  let cloth = make();

  // ---- materials, by the names the models use
  const std = (c: string, r: number, x: object = {}) => new MeshStandardMaterial({ color: c, roughness: r, ...x });
  const win = { uInv: { value: new Matrix4() }, uCut: { value: 0 } };
  const cut = (m: MeshStandardMaterial, front = true) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, win); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uInv; varying vec3 vB;").replace("#include <project_vertex>", "#include <project_vertex>\nvB=(uInv*modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uCut; varying vec3 vB;").replace("#include <color_fragment>", `#include <color_fragment>
      if(uCut>.001&&vB.z>.012){ vec2 q=abs(vB.xy-vec2(0.,.168))-vec2(.176,.118)*uCut+.03; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.03; if(d<0.) discard; ${front ? "float a=atan(vB.y-.168,vB.x); float dash=step(.42,fract((abs(vB.x)>.146?vB.y:vB.x)*95.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.80,.48),(1.-smoothstep(.0012,.002,abs(d-.0065)))*dash);" : ""} }`); }; return m; };
  weave.repeat.set(60, 60);
  const MAT: Record<string, MeshStandardMaterial> = {
    canvas: cut(std("#6B1739", 0.6, { normalMap: weave, normalScale: new Vector2(0.55, 0.55) })), lining: cut(std("#E3BF49", 0.78), false), label: cut(std("#ffffff", 0.85, { map: label }), false), tape: std("#1F4A31", 0.8), web: std("#22523A", 0.86), thread: std("#EEDFA6", 0.75),
    enamel: std("#F4F3EA", 0.2, { envMapIntensity: 1.5 }), enamelrim: std("#1D3B2C", 0.24), mugc: std("#F0D272", 0.2, { envMapIntensity: 1.6 }), tea: std("#7A3E16", 0.06), flask: std("#2C5C40", 0.34, { envMapIntensity: 1.8 }), steel: std("#CDD0CF", 0.24, { metalness: 1, envMapIntensity: 2.2 }), cupc: std("#F0D272", 0.32),
    jersey: std("#ffffff", 0.95, { map: teeMap, normalMap: teeN, normalScale: new Vector2(0.9, 0.9) }),
  };
  for (const t of [label, teeMap, teeN]) { t.flipY = false; t.needsUpdate = true; }
  const dress = (g: Object3D) => { g.traverse((o) => { const m = o as Mesh; if (m.isMesh) { const n = (m.material as MeshStandardMaterial).name.replace(/\.\d+$/, ""); m.material = MAT[n] ?? MAT.enamel; m.castShadow = m.receiveShadow = true; if (n === "thread" || n === "label") m.castShadow = false; } }); return g; };
  [gBag, gFlask, gMug, gPlate, gStrap, gTee].forEach(dress);
  const wrap = (...o: Object3D[]) => { const g = new Group(); g.add(...o); return g; };
  const plates = new Group(); for (let i = 0; i < 4; i++) { const p = gPlate.clone(); p.position.y = i * 0.0095; p.rotation.y = i * 1.3; plates.add(p); }
  const teeInner = wrap(gTee), objs: Record<string, Group> = { bag: wrap(gBag), tee: wrap(teeInner), flask: wrap(gFlask), mug: wrap(gMug), plates };
  const things: Thing[] = Object.entries(objs).map(([id, o]) => ({ id, o, at: PLACES[id], r: PLACES[id].r, y: 0, v: 0, s: 0, on: false, wait: 0, hit: false })); things.forEach((t) => { t.o.visible = false; scene.add(t.o); });
  const by = (id: string) => things.find((t) => t.id === id)!;
  const blob = document.createElement("canvas"); blob.width = blob.height = 128; { const c = blob.getContext("2d")!, g = c.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,.62)"); g.addColorStop(0.55, "rgba(0,0,0,.34)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  const blobT = new CanvasTexture(blob), under: Record<string, Mesh> = {}; for (const [id, w, d] of [["bag", 0.56, 0.33], ["flask", 0.14, 0.14], ["mug", 0.145, 0.145], ["plates", 0.31, 0.31]] as const) { const p = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); p.rotation.x = -Math.PI / 2; p.renderOrder = 2; scene.add(p); under[id] = p; }
  const strap = wrap(gStrap); strap.visible = false; scene.add(strap);

  // your own tee, laid next to ours as a dashed line at true size
  const line = [[-9.4,-36.7],[-13.2,-36.2],[-17.0,-35.5],[-20.8,-34.7],[-24.5,-34.0],[-28.4,-32.3],[-32.2,-29.6],[-35.9,-26.9],[-39.3,-23.2],[-42.5,-19.4],[-45.4,-16.1],[-43.2,-12.3],[-40.3,-8.5],[-37.2,-5.3],[-34.2,-8.7],[-31.1,-12.4],[-28.9,-10.2],[-28.5,-6.4],[-28.3,-2.6],[-28.0,1.2],[-27.7,5.0],[-27.2,8.9],[-26.7,12.6],[-26.4,16.4],[-26.5,20.2],[-26.4,24.0],[-26.4,27.8],[-26.5,31.6],[-26.4,35.1],[-22.8,35.7],[-19.0,36.4],[-15.2,37.1],[-11.4,37.4],[-7.6,37.5],[-3.8,37.2],[-0.0,36.7],[3.8,36.2],[7.6,35.7],[11.4,35.6],[15.2,35.7],[19.0,36.0],[22.8,36.4],[26.6,36.7],[27.9,33.4],[28.5,29.6],[28.8,25.8],[28.8,22.0],[28.7,18.2],[28.6,14.4],[28.3,10.6],[28.1,6.9],[27.8,3.0],[27.5,-0.8],[27.4,-4.6],[27.4,-8.4],[28.4,-12.1],[31.9,-10.7],[35.7,-7.4],[39.1,-7.0],[41.9,-10.8],[44.4,-14.6],[44.3,-18.3],[40.7,-21.8],[37.2,-25.6],[33.4,-28.6],[29.6,-31.2],[25.8,-33.5],[22.0,-34.2],[18.2,-34.8],[14.4,-35.6],[10.6,-36.1],[6.9,-35.7],[3.0,-35.0],[-0.8,-34.7],[-4.6,-35.2],[-8.4,-36.4]]; line.push(line[0], line[1]);
  const mineG = new BufferGeometry(); { const P: number[] = [], U: number[] = [], I: number[] = []; let run = 0; line.forEach(([x, y], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = 0.42; if (i) run += Math.hypot(x - a[0], y - a[1]); P.push((x - (dy / l) * w) / 100, 0, (y + (dx / l) * w) / 100, (x + (dy / l) * w) / 100, 0, (y - (dx / l) * w) / 100); U.push(run, 0, run, 1); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }); mineG.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); mineG.setAttribute("uv", new BufferAttribute(new Float32Array(U), 2)); mineG.setIndex(I); }
  const mine = new Mesh(mineG, new ShaderMaterial({ side: 2, transparent: true, depthTest: false, uniforms: { a: { value: 0 } }, vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 q;uniform float a;void main(){if(fract(q.x/3.2)>.66)discard;gl_FragColor=vec4(.957,.867,.478,a);}" })); mine.renderOrder = 5; mine.frustumCulled = false; mine.visible = false; scene.add(mine);

  // ---- what goes into the bag
  const inside = new Group(); objs.bag.add(inside); type Item = { key: string; o: Object3D; to: number[]; rot: number[]; t: number }; let items: Item[] = [];
  const foldedTee = () => { const g = new Group(), b = new Mesh(new RoundedBoxGeometry(0.25, 0.026, 0.155, 4, 0.012), std("#285237", 0.95)); b.castShadow = b.receiveShadow = true; g.add(b); return g; };
  const slot = (id: string, n: number): { to: number[]; rot: number[] } | null => {
    if (id === "plates") return n < 2 ? { to: [-0.055 + n * 0.02, 0.137, -0.052 + n * 0.042], rot: [Math.PI / 2, 0, 0] } : null;
    if (id === "flask") return n < 2 ? { to: [0.142 - n * 0.082, 0.014, 0.022], rot: [0, 0.6, 0] } : null;
    if (id === "mug") return n < 4 ? { to: [[-0.14, -0.06, -0.14, -0.06][n], n < 2 ? 0.012 : 0.092, 0.036], rot: [0, [2.6, 0.5, 2.2, 0.9][n], 0] } : null;
    if (id === "tee") return n < 4 ? { to: [-0.055, 0.2 + n * 0.028, 0.018], rot: [0.02 * n, 0, 0.03 - n * 0.02] } : null; return null; };
  let packKey = "";
  function pack() {
    const want: { key: string; id: string; n: number }[] = []; for (const id of ["plates", "flask", "mug", "tee"]) { const q = bus.pack.filter((l) => l.id === id).reduce((a, l) => a + l.qty, 0); for (let n = 0; n < q; n++) want.push({ key: id + n, id, n }); }
    const k = want.map((w) => w.key).join(); if (k === packKey) return; packKey = k; const noMug = !want.some((w) => w.id === "mug"), noPlates = !want.some((w) => w.id === "plates"); let d = 0;
    items = items.filter((i) => { if (want.some((w) => w.key === i.key)) return true; inside.remove(i.o); return false; });
    for (const w of want) { const s = slot(w.id, w.n); if (!s) continue; const old = items.find((i) => i.key === w.key), to = [...s.to]; if (w.id === "tee" && noMug) to[1] -= noPlates ? 0.17 : 0.02; if (w.id === "tee" && noMug && !noPlates) to[1] = 0.03 + w.n * 0.028; if (w.id === "tee" && !noMug && noPlates && want.filter((x) => x.id === "mug").length <= 2) to[1] -= 0.09;
      if (old) { old.to = to; continue; } const src = w.id === "plates" ? plates.clone() : w.id === "flask" ? gFlask.clone() : w.id === "mug" ? gMug.clone() : foldedTee(); src.visible = false; src.scale.setScalar(1); inside.add(src); items.push({ key: w.key, o: src, to, rot: s.rot, t: opts.reduced ? 1 : -(d++) * 0.16 }); }
  }

  // ---- size and camera
  let W = 0, H = 0; const now: Cam = { ...CAMS.shut }; let spin = 0, spinV = 0, spinTo = 0, first = true, px = 0, py = 0;
  const size = () => { const r = canvas.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); dpr = sharp(); R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; const t = W / H < 0.86; if (t !== tall) { tall = t; scene.remove(cloth.mesh); cloth = make(); settle(); } wake = 60; };
  const want: Cam = { ...CAMS.shut };
  const keys = ["x", "y", "z", "dist", "tilt", "az", "sx", "sy"] as const, val = (n: string, k: (typeof keys)[number]) => { const c = CAMS[n] ?? CAMS.open; const base = tall ? c.m?.[k] ?? c[k] : c[k]; if (k === "x" || k === "z") { const id = n === "pack" ? "bag" : n; const p = PLACES[id]; if (p) return base + (tall ? p.tall : p.wide)[k === "x" ? 0 : 1]; } return base; };

  // ---- the blanket's three moods: folded by the page, in the air, or at rest
  let mode: "hinge" | "air" | "rest" = "hinge", fold = 4, T = 0, power = 1, dir = 0, peel = 0, wake = 60, steps = 0, quiet = 0, gust = 3, grab: { i: number; x: number; y: number; z: number } | null = null, landed = false;
  function settle() { if (bus.open || opts.reduced) { fold = bus.fold; mode = fold > 0 ? "hinge" : "rest"; } else fold = 4; cloth.shape(cloth.goal, fold, peel); cloth.copy(cloth.goal); }
  settle(); let open = bus.open;
  const throwIt = () => { const t = bus.throwAt!; bus.throwAt = null; if (mode === "air") return; bus.open = true; if (bus.cam === "shut") bus.cam = "open"; power = cl(t.power, 0.6, 1.6); dir = cl(t.dir, -1, 1); if (opts.reduced) { fold = 0; mode = "rest"; cloth.shape(cloth.goal, 0); cloth.copy(cloth.goal); open = true; bus.onOpen.forEach((f) => f()); return; } cloth.reseed(); cloth.still(); T = 0; mode = "air"; landed = false; };

  function blanket(dt: number) {
    if (bus.throwAt && fold > 3.9) throwIt(); else if (bus.throwAt && mode !== "air") { bus.again = true; bus.throwAt = null; }
    if (bus.again && mode !== "air") { things.forEach((t) => (t.on = false)); fold = Math.min(4, (mode === "rest" ? 0 : fold) + dt * 3.6); mode = "hinge"; cloth.shape(cloth.goal, fold); cloth.copy(cloth.goal); wake = 20; if (fold >= 4) { bus.again = false; bus.throwAt = { power: 1 + Math.random() * 0.4, dir: Math.random() * 1.2 - 0.6 }; } return; }
    if (mode === "air") {
      steps = Math.min(4, steps + dt * 120); T += dt / 1.75; cloth.guide(cl(T), power, dir); while (steps >= 1) { cloth.step(T < 0.62 ? 0.075 : 0.05, 0.975, T < 0.5 ? 0.00006 : 0.00026, 4, null); steps--; }
      if (T > 0.8 && !landed) { landed = true; things.forEach((t, i) => (t.wait = 0.06 + i * 0.13)); open = true; bus.onOpen.forEach((f) => f()); }
      if (T >= 1.02) { mode = "rest"; fold = 0; quiet = 0; } wake = 40; return;
    }
    const target = bus.open ? bus.fold : 4; const p1 = bus.peel; if (Math.abs(p1 - peel) > 0.001) { peel += (p1 - peel) * (1 - Math.exp(-dt * 4.5)); wake = 20; quiet = 0; cloth.asleep = false; }
    if (Math.abs(target - fold) > 0.0005 || mode === "hinge") {
      if (opts.reduced) fold = target; const d = target - fold; fold += Math.sign(d) * Math.min(Math.abs(d), dt * (Math.abs(d) > 1.2 ? 2.4 : 1.15));
      if (Math.abs(d) > 0.0005 || first) { cloth.shape(cloth.goal, fold, peel); cloth.copy(cloth.goal); wake = 20; } if (fold <= 0) { mode = "rest"; quiet = 0; open = bus.open; if (open) bus.onOpen.forEach((f) => f()); } else if (target > 0) mode = "hinge"; if (fold > 0 || mode === "hinge") return;
    }
    // at rest it still gives: under a landing mug, a gust, or a finger
    gust -= dt; if (gust < 0 && !opts.reduced && !small) { gust = 5 + Math.random() * 5; const e = Math.random() * 2 - 1; cloth.bump(e * cloth.A * 0.4, -cloth.B * 0.45, 0.16, 0.0022); quiet = 0; }
    if (cloth.asleep && !grab) return; cloth.shape(cloth.goal, 0, peel); steps = Math.min(3, steps + dt * 120); let v = 0; while (steps >= 1) { v = cloth.step(0.07, 0.93, 0, 2, grab); steps--; }
    quiet = v < 0.00012 && !grab ? quiet + 1 : 0; if (quiet > 14) cloth.asleep = true; wake = Math.max(wake, 4);
  }

  // ---- pointer: turn a product, throw the parcel, lift an edge
  const ray = new Raycaster(), nd = new Vector2(), pl = new Plane(new Vector3(0, 1, 0), -BASE), hit = new Vector3(); let drag: null | { x: number; y: number; t: number; kind: "spin" | "throw" | "lift"; az: number } = null;
  const aim = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(nd, cam); };
  const down = (e: PointerEvent) => {
    if (e.button || bus.covered) return; aim(e); if (!ray.ray.intersectPlane(pl, hit)) return;
    if (!bus.open && Math.abs(hit.x) < 0.42 && Math.abs(hit.z) < 0.42) drag = { x: e.clientX, y: e.clientY, t: performance.now(), kind: "throw", az: 0 };
    else if (mode === "rest" && e.pointerType === "mouse" && (bus.cam === "open" || bus.cam === "blanket" || bus.cam === "shut")) { let best = -1, bd = 0.1; const P = cloth.pos; for (let i = 0; i < cloth.n; i++) { const d = Math.hypot(P[i * 4] - hit.x, P[i * 4 + 2] - hit.z); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { const q = best % cloth.nx, j = (best / cloth.nx) | 0, edge = Math.min(q, cloth.nx - 1 - q, j, cloth.nz - 1 - j); if (edge < 7) { drag = { x: e.clientX, y: e.clientY, t: 0, kind: "lift", az: 0 }; grab = { i: best, x: P[best * 4], y: P[best * 4 + 1], z: P[best * 4 + 2] }; for (let i = 0; i < cloth.n; i++) { const d = Math.hypot(P[i * 4] - hit.x, P[i * 4 + 2] - hit.z); cloth.free[i] = cl(1.25 - d / 0.42); } cloth.asleep = false; } } }
    if (!drag && ["bag", "flask", "mug", "plates", "tee", "blanket", "pack", "done", "fold4"].includes(bus.cam)) drag = { x: e.clientX, y: e.clientY, t: 0, kind: "spin", az: spinTo };
    if (drag) { canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = "grabbing"; }
  };
  const move = (e: PointerEvent) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; if (e.pointerType === "mouse") wake = Math.max(wake, 30); if (!drag && !bus.open && e.pointerType === "mouse") { aim(e); canvas.style.cursor = e.target === canvas && ray.ray.intersectPlane(pl, hit) && Math.abs(hit.x) < 0.42 && Math.abs(hit.z) < 0.42 ? "grab" : ""; } if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.kind === "spin") spinTo = drag.az - dx * 0.32; if (drag.kind === "lift" && grab) { const s = now.dist * 0.00115; grab.y = BASE + cl(-dy * s * 0.8, 0, 0.5); const o = grab.i * 4; void o; const a = (now.az * Math.PI) / 180; grab.x += ((e.movementX * Math.cos(a)) * s) * 0.8; grab.z += (-e.movementX * Math.sin(a)) * s * 0.8; cloth.asleep = false; } };
  const up = (e: PointerEvent) => { if (drag?.kind === "throw") { const dt = Math.max(60, performance.now() - drag.t), v = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) / dt; bus.fling(1 + v * 0.35, cl((e.clientX - drag.x) / 260, -1, 1)); } if (drag?.kind === "lift") { grab = null; cloth.free.fill(0); } drag = null; canvas.style.cursor = ""; };
  canvas.addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("resize", size);

  // ---- one frame
  const inv = new Matrix4(), v3 = new Vector3(), at = new Vector3(); let clock = 0, last = 0, raf = 0, slow = 0, seen = 0, was = 0, tune = 0, grassK = 1, frames = 0, cutBack: null | (() => void) = null, lastCam = "", mineA = 0, maskAge = 0;
  function step(dt: number) {
    clock += dt; wind.uT.value = clock; blanket(dt); if (bus.cam !== lastCam) { lastCam = bus.cam; spinTo = 0; spin = ((spin + 180) % 360) - 180; wake = 120; }
    for (const k of keys) { const a = val(bus.cam, k), b = bus.mix > 0 ? val(bus.to, k) : a; want[k] = a + (b - a) * ease(cl(bus.mix)); } want.sx += bus.shiftX; want.sy += bus.shiftY; want.dist *= bus.zoom; if (!tall && bus.cam === "open") { const q = cl((1.62 - W / H) / 0.32) * (1 - cl(bus.mix)); want.dist *= 1 + 0.14 * q; want.sx += 0.045 * q; want.sy += 0.075 * q; } if (tall && bus.cam === "open") { const q = cl((W / H - 0.47) / 0.1) * (1 - cl(bus.mix)); want.dist *= 1 + 0.2 * q; want.sy += 0.055 * q; }
    const f = first || opts.reduced ? 1 : 1 - Math.exp(-dt * 3.1); for (const k of keys) now[k] += (want[k] - now[k]) * f; spin += (spinTo - spin) * (1 - Math.exp(-dt * 7)); void spinV;
    const near = now.tilt < 80 ? 1 : 0, tl = ((now.tilt + (opts.reduced ? 0 : -py * 1.2 * near)) * Math.PI) / 180, az = ((now.az + spin + (opts.reduced ? 0 : px * 2.6 * near)) * Math.PI) / 180;
    at.set(now.x, now.y + (mode === "air" ? 0.12 * Math.sin(Math.PI * cl(T)) : 0), now.z); cam.position.set(at.x + Math.sin(az) * Math.cos(tl) * now.dist, at.y + Math.sin(tl) * now.dist, at.z + Math.cos(az) * Math.cos(tl) * now.dist); cam.up.set(tl > 1.4 ? -Math.sin(az) : 0, tl > 1.4 ? 0 : 1, tl > 1.4 ? -Math.cos(az) : 0); if (tl > 1.05) cam.up.set(-Math.sin(az) * Math.sin(tl), Math.cos(tl), -Math.cos(az) * Math.sin(tl)); cam.lookAt(at); cam.setViewOffset(W, H, -now.sx * W, -now.sy * H, W, H);
    first = false;
    // products
    const flat = mode === "rest" && fold <= 0; for (const t of things) {
      const shown = bus.show === "all" ? true : bus.show === "none" ? false : (bus.show as string[]).includes(t.id), beside = t.id === "bag" && Array.isArray(bus.show) && bus.show.includes("bag") && fold > 3.9 && mode === "hinge", on = shown && (flat || beside || (mode === "air" && landed)) && (open || beside) && !bus.again; if (beside && t.s === 0) t.at = { wide: [0.6, -0.12, -0.35], tall: [0.34, -0.42, -0.2] }; else if (!beside && t.s === 0) t.at = PLACES[t.id]; const p = tall ? t.at.tall : t.at.wide;
      if (on && !t.on) { t.on = true; t.hit = false; if (opts.reduced) { t.y = 0; t.s = 1; } else { t.y = 0.62; t.v = 0; t.s = Math.max(t.s, 0.001); } } if (!on && t.on) t.on = false;
      if (t.on) { if (t.wait > 0) { t.wait -= dt; } else { t.s += (1 - t.s) * (1 - Math.exp(-dt * 16)); if (t.y > 0 || t.v !== 0) { t.v -= 7.5 * dt; t.y += t.v * dt; if (t.y <= 0) { t.y = 0; if (!t.hit) { t.hit = true; if (flat || landed) cloth.bump(p[0], p[1], t.r, t.id === "tee" ? 0.0016 : 0.0034); } t.v = Math.abs(t.v) > 0.7 ? -t.v * 0.26 : 0; } wake = 20; } } }
      else if (t.s > 0) { t.s *= Math.exp(-dt * 14); t.y += dt * 0.9 * (1 - t.s); if (t.s < 0.01) { t.s = 0; t.y = 0; } wake = 20; }
            t.o.visible = t.s > 0.004; t.o.position.set(p[0], (t.at === PLACES[t.id] ? FLOOR : 0.022) + t.y, p[1]); t.o.rotation.y = p[2]; t.o.scale.setScalar(Math.max(0.001, t.s)); const c = under[t.id]; if (c) { c.visible = t.o.visible; c.position.set(p[0], FLOOR + 0.0012, p[1]); c.rotation.z = p[2]; (c.material as MeshBasicMaterial).opacity = t.s * cl(1 - t.y / 0.2); } }
    const tee = by("tee"), fx = bus.fit.chest / 56, fz = bus.fit.length / 72, k2 = opts.reduced ? 1 : 1 - Math.exp(-dt * 7); if (Math.abs(teeInner.scale.x - fx) + Math.abs(teeInner.scale.z - fz) > 0.0005) wake = Math.max(wake, 10); teeInner.scale.x += (fx - teeInner.scale.x) * k2; teeInner.scale.z += (fz - teeInner.scale.z) * k2;
    const mn = bus.fit.mine; mineA += ((mn && bus.cam === "tee" ? 1 : 0) - mineA) * k2; mine.visible = mineA > 0.01; if (mine.visible) { (mine.material as ShaderMaterial).uniforms.a.value = mineA; mine.position.set(tee.o.position.x, FLOOR + 0.034, tee.o.position.z); mine.rotation.y = tee.o.rotation.y; if (mn) { mine.scale.x += (mn.chest / 56 - mine.scale.x) * k2; mine.scale.z += (mn.length / 72 - mine.scale.z) * k2; } }
    // the bag's window and what is in it
    const cw = bus.cut ? 1 : 0; if (Math.abs(win.uCut.value - cw) > 0.002) { win.uCut.value += (cw - win.uCut.value) * (opts.reduced ? 1 : 1 - Math.exp(-dt * 4.2)); wake = 10; } if (win.uCut.value < 0.004) win.uCut.value = 0; objs.bag.updateMatrixWorld(); inv.copy(objs.bag.matrixWorld).invert(); win.uInv.value.copy(inv);
    if (bus.cut || bus.pack.length) pack(); inside.visible = win.uCut.value > 0.01 || bus.pack.length > 0; for (const i of items) { if (i.t < 1) { i.t = Math.min(1, i.t + dt / 0.62); wake = 10; } const t = cl(i.t), b = t < 0.62 ? 1 - (t / 0.62) ** 2 : 0.07 * Math.sin(((t - 0.62) / 0.38) * Math.PI); i.o.visible = i.t > 0; i.o.position.set(i.to[0], i.to[1] + b * 0.46, i.to[2]); i.o.rotation.set(i.rot[0] + b * 0.7, i.rot[1] + b * 0.9, i.rot[2]); }
    // the strap closes once the fourth fold is down
    const st = mode === "hinge" && fold > 3.97 && !bus.again ? 1 : 0; strap.userData.s = (strap.userData.s ?? st) + (st - (strap.userData.s ?? st)) * (opts.reduced ? 1 : 1 - Math.exp(-dt * (st ? 9 : 26))); strap.visible = strap.userData.s > 0.02; strap.position.y = BASE + 0.003 + (1 - strap.userData.s) * 0.05; strap.rotation.y = tall ? 0 : Math.PI / 2; strap.scale.set(1, 0.6 + 0.4 * strap.userData.s, 1);
    if (!cloth.asleep || mode !== "rest") { if (++maskAge % 2 === 0) press(mask, cloth.pos, cloth.n); }
    // labels that hang over the products
    if (bus.tagEls.size) { cam.updateMatrixWorld(); const show = bus.tags && flat && open; bus.tagEls.forEach((el, id) => { const t = PLACES[id], b = id === "blanket"; const top = bus.mix > 0.5, q = b ? (tall ? [-0.42, 0.93] : top ? [-0.72, -0.56] : [0.12, 0.63]) : tall ? t.tall : t.wide, p = [q[0], q[1] + (id === "tee" ? 0.27 : top && id === "bag" ? -0.17 : 0)]; v3.set(p[0], FLOOR + (b ? 0 : top ? 0.02 : t.top), p[1]).project(cam); const ok = show && Math.abs(v3.x) < 0.98 && Math.abs(v3.y) < 0.98 && (b || by(id).s > 0.9); el.style.transform = `translate(-50%,-100%) translate(${(((v3.x + 1) / 2) * W).toFixed(1)}px,${(((1 - v3.y) / 2) * H).toFixed(1)}px)`; el.dataset.on = ok ? "1" : "0"; }); }
  }
  const draw = () => R.render(scene, cam);
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop); const gap = t - (last || t), ms = Math.min(100, gap); if (document.hidden || bus.covered) { last = t; return; } if (opts.reduced && wake-- <= 0 && !bus.throwAt && Math.abs(bus.fold - fold) < 0.001 && bus.cam === lastCam) { last = t; if (Math.random() > 0.08) return; }
    last = t; step(ms / 1000); R.shadowMap.needsUpdate = wake > 0 || mode !== "rest" || !cloth.asleep; if (!opts.reduced && wake > 0) wake--; draw(); frames++;
    // if this computer struggles, give it less grass first and fewer pixels after. Stop when that no longer helps.
    if (tune < 5 && frames > 20 && gap < 250 && !navigator.webdriver) { slow += ms; if (++seen >= 45) { const avg = slow / seen; seen = 0; slow = 0; if (was && avg > was * 0.93) { tune = 9; if (cutBack) { cutBack(); cutBack = null; } } else if (avg > 21) { was = avg; tune++; const g0 = grassK, e0 = ease2; if (tune === 1) grassK = 0.72; else if (tune === 2) ease2 = 0.84; else if (tune === 3) grassK = 0.5; else ease2 = 0.7; thin(grassK); size(); cutBack = () => { grassK = g0; ease2 = e0; thin(grassK); size(); }; frames = 0; } else tune = 9; } }
  };
  size(); step(0.016); press(mask, cloth.pos, cloth.n); R.compile(scene, cam); draw(); R.shadowMap.needsUpdate = true; bus.live = true; opts.onReady(); (canvas as any).lawn = { step, draw: () => { R.shadowMap.needsUpdate = true; draw(); }, bus, stop: () => cancelAnimationFrame(raf), get state() { return { mode, fold, T, quiet, asleep: cloth.asleep, tune, grass: grassK, dpr }; } };
  raf = requestAnimationFrame(loop);
  return () => { dead = true; void dead; bus.live = false; cancelAnimationFrame(raf); canvas.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("resize", size); R.dispose(); };
}
