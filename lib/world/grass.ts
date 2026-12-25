// The lawn: one blade drawn many times. It leans in the wind and lies down under the blanket.
import { BufferAttribute, BufferGeometry, Color, DataTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, MeshLambertMaterial, PlaneGeometry, RedFormat, UnsignedByteType } from "three";
export const SPAN = 3.6, CELLS = 80;
const NOISE = /* glsl */ `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float patch2(vec2 p){return vn(p*.9)*.55+vn(p*2.7+7.)*.3+vn(p*7.+3.)*.15;}`;
const ROOT = "vec3(.018,.034,.003)", LOW = "vec3(.066,.118,.012)", TIP = "vec3(.225,.325,.078)";

export function lawn(count: number, small: boolean) {
  const mask = new DataTexture(new Uint8Array(CELLS * CELLS), CELLS, CELLS, RedFormat, UnsignedByteType); mask.minFilter = mask.magFilter = LinearFilter; mask.needsUpdate = true;
  const u = { uT: { value: 0 }, tMask: { value: mask }, uWind: { value: 1 } };
  // a tuft of five blades, drawn many times
  const g = new InstancedBufferGeometry(), P: number[] = [], Q: number[] = [], I: number[] = []; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let b = 0; b < 5; b++) { const a = b * 2.51 + rnd(), r = b ? 0.012 + 0.016 * rnd() : 0, yaw = rnd() * 6.28, h = 0.66 + 0.6 * rnd(), w = 0.8 + 0.5 * rnd(), l = a + (rnd() - 0.5) * 1.4, lean = 0.25 + 0.75 * rnd(), o = P.length / 3;
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.4, 0.5], [0.4, 0.5], [0, 1]]) { P.push(Math.cos(a) * r, y, Math.sin(a) * r); Q.push(Math.cos(yaw) * x * w, Math.sin(yaw) * x * w, h, l + lean * 100 * 0, lean); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); const q1: number[] = [], q2: number[] = []; for (let i = 0; i < Q.length; i += 5) { q1.push(Q[i], Q[i + 1], Q[i + 2]); q2.push(Math.cos(Q[i + 3]) * Q[i + 4], Math.sin(Q[i + 3]) * Q[i + 4]); }
  g.setAttribute("aB", new BufferAttribute(new Float32Array(q1), 3)); g.setAttribute("aL", new BufferAttribute(new Float32Array(q2), 2)); g.setAttribute("normal", new BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
  const h2 = (x: number, y: number) => { let a = x * 123.34, b = y * 456.21; a -= Math.floor(a); b -= Math.floor(b); const d = a * (a + 45.32) + b * (b + 45.32); a += d; b += d; const r = a * b; return r - Math.floor(r); };
  const vn = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, k = y - j; f = f * f * (3 - 2 * f); k = k * k * (3 - 2 * k); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - k) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * k; };
  const O = new Float32Array(count * 4), S = new Float32Array(count * 4), near = small ? 2.9 : 2.7, R = small ? 7 : 8.5;
  for (let i = 0; i < count; i++) { // thick where people look, thinner and bigger further out
    const inn = rnd() < 0.66, r = inn ? Math.sqrt(rnd()) * near * (0.78 + 0.62 * rnd() * rnd()) : near * 0.8 + Math.pow(rnd(), 0.95) * (R - near * 0.8), a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, far = Math.max(0, r - near + 0.5);
    const p = vn(x * 1.17, z * 1.17) * 0.55 + vn(x * 3.5 + 7, z * 3.5 + 7) * 0.3 + vn(x * 9 + 3, z * 9 + 3) * 0.15;
    O.set([x, z, rnd() * Math.PI * 2, rnd()], i * 4); S.set([(0.046 + 0.022 * rnd()) * (0.8 + 0.42 * p) * (1 + far * 0.08), (small ? 0.0075 : 0.0056) * (1 + far * 0.4), 1 + far * 0.55, p], i * 4);
  }
  g.setAttribute("aO", new InstancedBufferAttribute(O, 4)); g.setAttribute("aS", new InstancedBufferAttribute(S, 4)); g.instanceCount = count;
  const mat = new MeshLambertMaterial({ side: 2 });
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aO,aS; attribute vec3 aB; attribute vec2 aL; uniform float uT,uWind; uniform sampler2D tMask; varying vec3 vTint; varying float vH,vFar;`)
      .replace("#include <beginnormal_vertex>", "float ca=cos(aO.z),sa=sin(aO.z); mat2 rm=mat2(ca,sa,-sa,ca); vec2 lean=rm*aL; vec3 objectNormal=normalize(vec3(lean.x*.55,1.,lean.y*.55));")
      .replace("#include <begin_vertex>", `vec2 root=aO.xy+rm*position.xz*aS.z; vec2 muv=root/${SPAN.toFixed(1)}+.5; float in1=step(0.,min(min(muv.x,muv.y),min(1.-muv.x,1.-muv.y))); float m=texture(tMask,muv).r*in1; float y=position.y;
        float H=aS.x*aB.z*(1.-.95*smoothstep(.25,.8,m)),wd=aS.y*(1.-.7*smoothstep(.4,.9,m));
        float g1=sin(dot(root,vec2(2.1,1.1))-uT*1.7)*.5+.5; g1*=.5+.5*sin(dot(root,vec2(-.9,1.7))*1.3+uT*.8); vec2 ln=lean*.8+vec2(.85,.35)*(g1*.9*uWind+.09*sin(uT*3.1+aO.w*30.));
        ln*=1.+m*1.5; vec2 side=rm*aB.xy*wd; vec3 transformed=vec3(root.x+side.x,0.,root.y+side.y); transformed.xz+=ln*H*y*y*.72; transformed.y+=H*y*(1.-.22*min(1.6,dot(ln,ln))*y*.6);
        vTint=mix(vec3(.80,.90,.74),vec3(1.20,1.12,1.10),aS.w)*(.80+.40*fract(aO.w*7.+aB.z*13.)); vH=y; vFar=smoothstep(2.,4.6,length(root)); vTint*=1.-.45*smoothstep(.02,.5,m);`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTint; varying float vH,vFar;").replace("#include <color_fragment>", `vec3 rt=mix(${ROOT},mix(${LOW},${TIP},.36),vFar); vec3 gc=mix(rt,mix(${LOW},rt,vFar),smoothstep(0.,.45,vH)); gc=mix(gc,mix(${TIP},rt*1.12,vFar*.8),smoothstep(.35,1.,vH)); diffuseColor.rgb=gc*vTint;`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);"); };
  const blades = new Mesh(g, mat); blades.frustumCulled = false; blades.receiveShadow = true;
  const gm = new MeshLambertMaterial({ color: new Color(1, 1, 1) });
  gm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vP; ${NOISE}`).replace("#include <color_fragment>", `float r=length(vP); float fine=vn(vP*vec2(150.,60.))*.5+vn(vP*vec2(60.,190.))*.5; float pt=patch2(vP*1.3); vec3 tn=mix(vec3(.80,.90,.74),vec3(1.20,1.12,1.10),pt); vec3 far=mix(${LOW},${TIP},.12+.62*fine)*tn; vec3 nr=mix(${ROOT},${LOW},.25+.6*fine)*tn; diffuseColor.rgb=mix(nr,far,smoothstep(${small ? "1.9,3.9" : "1.8,3.9"},r));`); };
  const ground = new Mesh(new PlaneGeometry(60, 60), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  return { blades, ground, mask, u };
}
export function press(mask: DataTexture, pos: Float32Array, n: number) {
  const D = mask.image.data as unknown as Uint8Array; D.fill(0); const k = CELLS / SPAN;
  for (let i = 0; i < n; i++) { const y = pos[i * 4 + 1]; if (y > 0.2) continue; const w = Math.round(255 * Math.min(1, Math.max(0, 1 - (y - 0.07) / 0.13))), cx = Math.round(pos[i * 4] * k + CELLS / 2 - 0.5), cz = Math.round(pos[i * 4 + 2] * k + CELLS / 2 - 0.5); if (cx < 0 || cz < 0 || cx >= CELLS || cz >= CELLS) continue; const o = cz * CELLS + cx; if (D[o] < w) D[o] = w; }
  mask.needsUpdate = true;
}
