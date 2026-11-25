// The hero orb: a noise-displaced sphere shaded with the current palette.
// Follows the pointer, can be spun by dragging sideways, pauses off screen.
import {
  WebGLRenderer, Scene, PerspectiveCamera, IcosahedronGeometry, ShaderMaterial, Mesh, Vector3,
} from 'three';
import { palette } from '../lib/theme-core.js';

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const vertexShader = /* glsl */ `
uniform float uTime; uniform float uAmp;
varying vec3 vNormal; varying vec3 vView; varying float vNoise;
${NOISE}
float field(vec3 p){
  return snoise(p*1.05+vec3(uTime*0.18,uTime*0.13,0.0)) + 0.22*snoise(p*2.2-vec3(0.0,uTime*0.21,uTime*0.15));
}
vec3 displace(vec3 p){ vec3 n=normalize(p); return p + n*field(n)*uAmp; }
void main(){
  vec3 n=normalize(position);
  vec3 t=normalize(abs(n.y)>0.99 ? cross(n,vec3(1.0,0.0,0.0)) : cross(n,vec3(0.0,1.0,0.0)));
  vec3 b=normalize(cross(n,t));
  float e=0.015;
  vec3 p0=displace(position);
  vec3 p1=displace(normalize(position+t*e));
  vec3 p2=displace(normalize(position+b*e));
  vec3 dn=normalize(cross(p1-p0,p2-p0));
  if(dot(dn,n)<0.0) dn=-dn;
  vNoise=field(n);
  vNormal=normalize(normalMatrix*dn);
  vec4 mv=modelViewMatrix*vec4(p0,1.0);
  vView=-mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uA1; uniform vec3 uA2; uniform vec3 uA3; uniform float uTime;
varying vec3 vNormal; varying vec3 vView; varying float vNoise;
void main(){
  vec3 N=normalize(vNormal); vec3 V=normalize(vView);
  float fres=pow(1.0-max(dot(N,V),0.0),2.4);
  float t=0.5+0.5*vNoise;
  vec3 base=mix(uA1,uA2,smoothstep(0.25,0.85,t));
  base=mix(base,uA3,smoothstep(0.45,1.0,N.y*0.5+0.5+0.15*sin(uTime*0.4+vNoise*2.0)));
  vec3 L=normalize(vec3(-0.5,0.8,0.7));
  float diff=max(dot(N,L),0.0);
  vec3 H=normalize(L+V);
  float spec=pow(max(dot(N,H),0.0),56.0);
  vec3 col=base*(0.42+0.7*diff)+vec3(spec*0.6)+fres*mix(uA3,vec3(1.0),0.45)*0.75;
  gl_FragColor=vec4(col,1.0);
}`;

export function mountOrb(host: HTMLElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.6);

  let saved: unknown;
  try { saved = JSON.parse(localStorage.getItem('ak-theme') || 'null'); } catch { saved = null; }
  const initial = palette(saved || undefined).gl;
  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.085 },
    uA1: { value: new Vector3(...initial.a1) },
    uA2: { value: new Vector3(...initial.a2) },
    uA3: { value: new Vector3(...initial.a3) },
  };
  const target = { a1: new Vector3(...initial.a1), a2: new Vector3(...initial.a2), a3: new Vector3(...initial.a3) };
  const mesh = new Mesh(new IcosahedronGeometry(1, 64), new ShaderMaterial({ uniforms, vertexShader, fragmentShader }));
  scene.add(mesh);

  const resize = () => {
    const s = host.clientWidth;
    renderer.setSize(s, s, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);

  // pointer tilt + sideways drag to spin
  const tilt = { x: 0, y: 0 };
  let spin = 0, inertia = 0, dragging = false, lastX = 0, startX = 0, startY = 0, decided = false;
  window.addEventListener('pointermove', (e) => {
    tilt.x = (e.clientY / innerHeight - 0.5) * 0.5;
    tilt.y = (e.clientX / innerWidth - 0.5) * 0.7;
  }, { passive: true });
  host.addEventListener('pointerdown', (e) => { dragging = true; decided = false; lastX = startX = e.clientX; startY = e.clientY; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    if (!decided) {
      // only take over horizontal drags, so vertical swipes still scroll the page
      if (Math.abs(e.clientX - startX) < 6 && Math.abs(e.clientY - startY) < 6) return;
      decided = true;
      if (Math.abs(e.clientY - startY) > Math.abs(e.clientX - startX)) { dragging = false; return; }
    }
    inertia = (e.clientX - lastX) * 0.01;
    spin += inertia;
    lastX = e.clientX;
  }, { passive: true });
  window.addEventListener('pointerup', () => { dragging = false; });

  // palette changes glide in
  window.addEventListener('ak:theme', (e: Event) => {
    const gl = (e as CustomEvent).detail.gl;
    target.a1.set(gl.a1[0], gl.a1[1], gl.a1[2]);
    target.a2.set(gl.a2[0], gl.a2[1], gl.a2[2]);
    target.a3.set(gl.a3[0], gl.a3[1], gl.a3[2]);
    if (reduce || !running) { uniforms.uA1.value.copy(target.a1); uniforms.uA2.value.copy(target.a2); uniforms.uA3.value.copy(target.a3); renderer.render(scene, camera); }
  });

  let last = performance.now();
  let running = false, raf = 0, visible = true;
  const frame = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    uniforms.uTime.value += dt;
    if (!dragging) { spin += 0.25 * dt + inertia; inertia *= 0.94; }
    mesh.rotation.y += (spin + tilt.y - mesh.rotation.y) * 0.08;
    mesh.rotation.x += (tilt.x - mesh.rotation.x) * 0.06;
    uniforms.uA1.value.lerp(target.a1, 0.15);
    uniforms.uA2.value.lerp(target.a2, 0.15);
    uniforms.uA3.value.lerp(target.a3, 0.15);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  const start = () => { if (running || reduce) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  new IntersectionObserver(([it]) => { visible = it.isIntersecting; visible && !document.hidden ? start() : stop(); }).observe(host);
  document.addEventListener('visibilitychange', () => { document.hidden || !visible ? stop() : start(); });

  renderer.render(scene, camera);
  host.classList.add('gl-ready');
  if (!reduce) start();
}
