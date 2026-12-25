// The blanket: a grid of points on the processor, drawn as a thick quilt on the graphics card.
import { BufferAttribute, BufferGeometry, Color, DataTexture, FloatType, Mesh, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, RGBADepthPacking, RGBAFormat, Texture } from "three";

export const BASE = 0.03;                    // the grass under it is pressed to this height
const LAYER = 0.0056;                        // one layer of the folded stack
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const CUBIC = /* glsl */ `
uniform sampler2D tPos; uniform vec2 uN; attribute vec4 aC; varying vec2 vC; varying float vSide;
vec4 w3(float t){float u=1.-t;return vec4(u*u*u,3.*t*t*t-6.*t*t+4.,3.*u*u*u-6.*u*u+4.,t*t*t)/6.;}
vec4 d3(float t){float u=1.-t;return vec4(-.5*u*u,1.5*t*t-2.*t,-1.5*u*u+2.*u,.5*t*t);}
void cloth(vec2 c,out vec3 p,out vec3 du,out vec3 dv){
  vec2 g=c*(uN-1.),i=min(floor(g),uN-2.),f=g-i; vec4 wx=w3(f.x),wy=w3(f.y),dx=d3(f.x),dy=d3(f.y); p=vec3(0.);du=vec3(0.);dv=vec3(0.);
  for(int y=0;y<4;y++){vec3 a=vec3(0.),b=vec3(0.);for(int x=0;x<4;x++){ivec2 q=ivec2(clamp(i+vec2(float(x-1),float(y-1)),vec2(0.),uN-1.));vec3 s=texelFetch(tPos,q,0).xyz;a+=s*wx[x];b+=s*dx[x];}p+=a*wy[y];du+=b*wy[y];dv+=a*dy[y];}
}`;
const NORMAL = /* glsl */ `vec3 cp,cu,cv; cloth(aC.xy,cp,cu,cv); vec3 cn=normalize(cross(cv,cu)+vec3(0.,1e-7,0.)); vec3 co=normalize(cu)*sign(aC.x-.5)*step(.499,abs(aC.x-.5))+normalize(cv)*sign(aC.y-.5)*step(.499,abs(aC.y-.5));
vec3 objectNormal=normalize(mix(cn*aC.z,normalize(co+1e-6),aC.w)); vC=aC.xy; vSide=aC.z;`;
const PLACE = /* glsl */ `vec3 transformed=cp+cn*aC.z*.0026*(1.-.35*aC.w)+(aC.w>.5?normalize(co+1e-6)*.0022:vec3(0.));`;

export class Cloth {
  nx: number; nz: number; n: number; pos: Float32Array; prev: Float32Array; goal: Float32Array; tex: DataTexture; mesh: Mesh; free: Float32Array;
  private L: number[] = []; private seed = 1; asleep = false;
  constructor(public A: number, public B: number, check: Texture, fine: boolean) {
    const d = 0.0357; this.nx = Math.round(A / d) + 1; this.nz = Math.round(B / d) + 1; this.n = this.nx * this.nz;
    this.pos = new Float32Array(this.n * 4); this.prev = new Float32Array(this.n * 4); this.goal = new Float32Array(this.n * 4); this.free = new Float32Array(this.n);
    this.tex = new DataTexture(this.pos, this.nx, this.nz, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; this.tex.needsUpdate = true;
    const dx = A / (this.nx - 1), dz = B / (this.nz - 1), dd = Math.hypot(dx, dz); this.L = [dx, dz, dd, dx * 2, dz * 2];
    this.mesh = new Mesh(this.build(fine ? 2.6 : 1.7), this.material(check)); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    const uniforms = { tPos: { value: this.tex }, uN: { value: [this.nx, this.nz] } };
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    for (const m of [this.mesh.material as MeshStandardMaterial, depth]) {
      const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>" + CUBIC).replace("#include <beginnormal_vertex>", m === depth ? "" : NORMAL).replace("#include <begin_vertex>", (m === depth ? NORMAL : "") + PLACE); old.call(m, s, r);
      };
    }
    this.mesh.customDepthMaterial = depth;
  }
  private material(check: Texture) {
    const m = new MeshStandardMaterial({ map: check, roughness: 0.93, color: 0xffffff });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uAB: { value: [this.A, this.B] }, uUnder: { value: new Color("#EBCB55") }, uEdge: { value: new Color("#74193F") } });
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vC; varying float vSide; uniform vec2 uAB; uniform vec3 uUnder,uEdge;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec2 ed=min(vC,1.-vC)*uAB; float e=min(ed.x,ed.y); float under=step(vSide,-.02);
          diffuseColor.rgb=mix(diffuseColor.rgb,uUnder,under);
          vec2 cr=vC*vec2(4.,uAB.y>uAB.x?4.:4.); vec2 cd=(fract(cr+.5)-.5)/4.*uAB/.011; cd=cd*exp(-cd*cd); diffuseColor.rgb*=1.+.10*(cd.x+cd.y)*(1.-under*.4);
          diffuseColor.rgb*=1.-.22*smoothstep(.0225,.014,e)*(1.-under);
          diffuseColor.rgb=mix(uEdge,diffuseColor.rgb,smoothstep(.0135,.0145,e));`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(roughness,.46,under*smoothstep(.0135,.0145,e));");
    };
    return m;
  }
  private build(f: number) {
    const mx = Math.round(this.nx * f), mz = Math.round(this.nz * f), C: number[] = [], U: number[] = [], I: number[] = [];
    const put = (u: number, v: number, s: number, r: number) => { C.push(u, v, s, r); U.push((u * this.A) / 0.4, (v * this.B) / 0.4); return C.length / 4 - 1; };
    for (const s of [1, -1]) { const o = C.length / 4; for (let j = 0; j <= mz; j++) for (let i = 0; i <= mx; i++) put(i / mx, j / mz, s, 0);
      for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const a = o + j * (mx + 1) + i, b = a + 1, c = a + mx + 1, d = c + 1; s > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } }
    const ring: [number, number][] = []; for (let i = 0; i < mx; i++) ring.push([i / mx, 0]); for (let j = 0; j < mz; j++) ring.push([1, j / mz]); for (let i = mx; i > 0; i--) ring.push([i / mx, 1]); for (let j = mz; j > 0; j--) ring.push([0, j / mz]);
    const o = C.length / 4; for (const [u, v] of ring) { put(u, v, 1, 0.45); put(u, v, 0, 1); put(u, v, -1, 0.45); }
    for (let i = 0; i < ring.length; i++) { const a = o + i * 3, b = o + ((i + 1) % ring.length) * 3; for (const h of [0, 1]) I.push(a + h, b + h, a + h + 1, b + h, b + h + 1, a + h + 1); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array((C.length / 4) * 3), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array((C.length / 4) * 3), 3)); g.setAttribute("aC", new BufferAttribute(new Float32Array(C), 4)); g.setAttribute("uv", new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g;
  }
  /** Flat on the grass, or folded: 0 is open, 4 is a parcel. Each fold is a real hinge, so layers stack in the right order. */
  shape(out: Float32Array, f: number, peel = 0) {
    const { nx, nz, A, B } = this, g = [1, 2, 3, 4].map((k) => cl(f - k + 1)).map((t) => t * t * (3 - 2 * t));
    const cx = -(A / 4) * g[0] - (A / 8) * g[2], cz = (B / 4) * g[1] - (B / 8) * g[3], flat = 1 - cl(f);
    let px = 0, py = 0;
    // turn the side s of the line c over it. H is the top of the stack, so every layer keeps its place
    const hinge = (p: number, y: number, c: number, H: number, reach: number, t: number, s: number) => {
      const d = (p - c) * s, w = 0.018 + H * 0.9; px = p; py = y; if (d < -w) return;
      const th = Math.PI * t * ss(-w, w, d) + 0.55 * Math.sin(Math.PI * t) * (cl(d / reach) - 0.45) * ss(0, w * 2, d), co = Math.cos(th), si = Math.sin(th), h = y - H;
      px = c + s * (d * co - h * si); py = H + d * si + h * co;
    };
    for (let j = 0, i = 0; j < nz; j++) for (let q = 0; q < nx; q++, i++) {
      let x = (q / (nx - 1) - 0.5) * A, z = (j / (nz - 1) - 0.5) * B, y = LAYER / 2;
      if (flat > 0) { const e = 1 + 3.2 * (1 - ss(0, 0.13, Math.min(A / 2 - Math.abs(x), B / 2 - Math.abs(z)))); y += flat * (0.0028 + e * (0.0014 * Math.sin(x * 6.1 + z * 3.3 + this.seed) + 0.0013 * Math.sin(z * 11.7 - x * 5.2 + this.seed * 2) + 0.0007 * Math.sin(x * 23 + z * 7)) + (e - 1) * 0.0012); }
      if (peel > 0) { // the near right corner turns over to show the waxed side
        const r = Math.SQRT1_2, sum = (A / 2 - x + B / 2 - z) * r, dif = (A / 2 - x - B / 2 + z) * r, d = 0.36 - sum;
        if (d > -0.05) { const th = Math.PI * peel * 0.985 * ss(-0.05, 0.05, d), H = 0.02, h = y - H, back = 0.36 - (d * Math.cos(th) - h * Math.sin(th)); y = H + d * Math.sin(th) + h * Math.cos(th); x = A / 2 - (back + dif) * r; z = B / 2 - (back - dif) * r; }
      }
      if (g[0] > 0) { // picked up by the middle and laid down on one side, so the checks stay outside
        const t = g[0], L = A / 2, th = (Math.PI / 2) * Math.sin(Math.PI * t), co = Math.cos(th), si = Math.sin(th), late = t > 0.5 ? 1 : 0, sag = 0.13 * Math.sin(2 * th) * (1 + 0.35 * Math.sin(z * 5 + 1)), rip = 0.022 * Math.sin(2 * th) * Math.sin(z * 13 + this.seed);
        if (x <= 0) { const d = x + L, h = y + LAYER * ss(0.5, 1, t); x = -L + d * co - h * si; y = d * si + h * co - sag * Math.sin((Math.PI * d) / L); x += rip * Math.sin((Math.PI * d) / L); }
        else { const e = x / L, h = LAYER * 1.0 - y, ex = late ? -L : -L + 2 * L * co; const rx = -L + L * co, ry = L * si; x = rx + (ex - rx) * e; y = ry * (1 - e) + (t > 0.5 ? h : y) + sag * 0.55 * Math.sin(Math.PI * e) * -1; x += (late ? 0.2 : -1) * sag * 0.35 * Math.sin(Math.PI * e) + rip * Math.sin(Math.PI * e); }
        if (y < LAYER / 2) y = LAYER / 2;
      }
      if (g[1] > 0) { hinge(z, y, 0, 2 * LAYER, B / 2, g[1], -1); z = px; y = py; }
      if (g[2] > 0) { hinge(x, y, -A / 4, 4 * LAYER, A / 4, g[2], 1); x = px; y = py; }
      if (g[3] > 0) { hinge(z, y, B / 4, 8 * LAYER, B / 4, g[3], 1); z = px; y = py; }
      out[i * 4] = x - cx; out[i * 4 + 1] = y + BASE; out[i * 4 + 2] = z - cz;
    }
  }
  /** Where a thrown blanket would like to be after T (0 to 1). The cloth itself decides the rest. */
  guide(T: number, power: number, dir: number) {
    const { nx, nz, A, B, goal: G } = this, L = ss(0.05, 0.6, T), W = ss(0.0, 0.46, T), up = Math.pow(Math.sin(Math.PI * cl(Math.pow(T, 0.78))), 1.25) * (0.62 + 0.16 * power);
    for (let j = 0, i = 0; j < nz; j++) for (let q = 0; q < nx; q++, i++) {
      const a = (q / (nx - 1)) * 2 - 1, s = 1 - j / (nz - 1);
      G[i * 4] = a * (A / 2) * (0.24 + 0.76 * W) + dir * 0.35 * up * (0.3 + s);
      G[i * 4 + 2] = (0.2 + (B / 2 - 0.2) * W) - s * (0.4 + (B - 0.4) * L) - 0.22 * up * s;
      G[i * 4 + 1] = BASE + 0.003 + up * (0.42 + 0.78 * Math.sin(Math.PI * (0.15 + 0.7 * s))) * (0.72 + 0.28 * Math.cos((a * Math.PI) / 2)) + 0.1 * (1 - T) * L * Math.sin(8.5 * s - 15 * T + 2.2 * a + this.seed) + 0.05 * (1 - T) * W * Math.sin(6 * a + 9 * T);
    }
  }
  reseed() { this.seed = Math.random() * 6.28; }
  still() { this.prev.set(this.pos); }
  copy(src: Float32Array) { this.pos.set(src); this.prev.set(src); this.tex.needsUpdate = true; this.asleep = false; }
  bump(x: number, z: number, r: number, v: number) { this.asleep = false; const { pos: P, prev: Q } = this; for (let i = 0; i < this.n; i++) { const d = Math.hypot(P[i * 4] - x, P[i * 4 + 2] - z); if (d < r * 3) Q[i * 4 + 1] -= v * (Math.exp((-d * d) / (r * r)) * -1 + 0.85 * Math.exp(-((d - r * 1.5) ** 2) / (r * r * 0.25))); } }
  /** One small step of time. pull is how strongly each point goes to its goal. */
  step(pull: number, damp: number, grav: number, iters: number, grab: { i: number; x: number; y: number; z: number } | null) {
    const { pos: P, prev: Q, goal: G, n, nx, nz, free: F } = this, [lx, lz, ld, bx, bz] = this.L; let most = 0;
    for (let i = 0; i < n; i++) { const o = i * 4, k = pull * (1 - F[i]);
      for (let c = 0; c < 3; c++) { const v = (P[o + c] - Q[o + c]) * damp; Q[o + c] = P[o + c]; P[o + c] += v + (G[o + c] - P[o + c]) * k; const m = Math.abs(v); if (m > most) most = m; } P[o + 1] -= grav * (1 - 0.0 * k); }
    const fix = grab ? grab.i : -1;
    const link = (a: number, b: number, L: number, st: number) => { const p = a * 4, q = b * 4, x = P[q] - P[p], y = P[q + 1] - P[p + 1], z = P[q + 2] - P[p + 2], d2 = x * x + y * y + z * z; if (d2 < 1e-12) return; const d = Math.sqrt(d2); let k = (d - L) / d; k *= d > L ? st : st * 0.12; const wa = a === fix ? 0 : b === fix ? 1 : 0.5, wb = b === fix ? 0 : a === fix ? 1 : 0.5; P[p] += x * k * wa; P[p + 1] += y * k * wa; P[p + 2] += z * k * wa; P[q] -= x * k * wb; P[q + 1] -= y * k * wb; P[q + 2] -= z * k * wb; };
    for (let it = 0; it < iters; it++) {
      if (grab) { const o = grab.i * 4; P[o] = grab.x; P[o + 1] = grab.y; P[o + 2] = grab.z; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; if (i + 1 < nx) link(a, a + 1, lx, 0.95); if (j + 1 < nz) link(a, a + nx, lz, 0.95); if (i + 1 < nx && j + 1 < nz) { link(a, a + nx + 1, ld, 0.5); link(a + 1, a + nx, ld, 0.5); } if (it === 0) { if (i + 2 < nx) link(a, a + 2, bx, 0.35); if (j + 2 < nz) link(a, a + 2 * nx, bz, 0.35); } }
    }
    for (let i = 0; i < n; i++) { const o = i * 4 + 1; if (P[o] < BASE) { P[o] = BASE; Q[o - 1] += (P[o - 1] - Q[o - 1]) * 0.3; Q[o + 1] += (P[o + 1] - Q[o + 1]) * 0.3; } }
    this.tex.needsUpdate = true; return most;
  }
}
