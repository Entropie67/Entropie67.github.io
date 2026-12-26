/* =====================================================================
   nuage.js — le moteur : 40 000 points, un seul nuage pour tout l'exposé.

   Chaque point a une position, une vitesse et une couleur ; une scène ne
   fait que lui donner une cible. Le passage d'un écran à l'autre est donc
   toujours le même nuage qui se réarrange, jamais un fondu.

   Coordonnées : celles de la scène HTML, 1280 × 720, origine en haut à
   gauche. Aucun fichier n'est chargé : tout marche hors ligne.
   ===================================================================== */
(function(){
'use strict';
const N = 40000;
const W = 1280, H = 720;

const X = new Float32Array(N), Y = new Float32Array(N);
const VX = new Float32Array(N), VY = new Float32Array(N);
const TX = new Float32Array(N), TY = new Float32Array(N);
const C = new Float32Array(N*4), TC = new Float32Array(N*4);
const S = new Float32Array(N), TS = new Float32Array(N);
const K = new Float32Array(N), D = new Float32Array(N);      // raideur, retard
const R = new Float32Array(N), R2 = new Float32Array(N);     // deux tirages fixes par point

/* tirage reproductible : l'exposé est le même à chaque répétition */
let graine = 20261211;
function alea(){
  graine = (graine + 0x6D2B79F5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function gauss(){
  return Math.sqrt(-2*Math.log(1 - alea())) * Math.cos(6.283185*alea());
}

for(let i=0;i<N;i++){
  R[i] = alea(); R2[i] = alea();
  const a = 6.283185*alea(), r = 200 + 900*Math.sqrt(alea());
  X[i] = TX[i] = W/2 + r*Math.cos(a);
  Y[i] = TY[i] = H/2 + r*Math.sin(a);
  K[i] = 26 + 40*R[i];
  D[i] = 0.55*R2[i];
  S[i] = TS[i] = 1.6;
}

/* ---------- affichage : WebGL, avec un repli en dessin 2D ---------- */
const cv = document.getElementById('nuage');
const calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl = null, g2 = null, prog, bP, bC, bS, uRes, uEch, uCarre;
try{ gl = cv.getContext('webgl', {alpha:true, antialias:false, premultipliedAlpha:true, powerPreference:'high-performance'}); }catch(e){}

const PB = new Float32Array(N*2), CB = new Uint8Array(N*4);

function preparerGL(){
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER,
    'attribute vec2 p;attribute vec4 c;attribute float s;uniform vec2 res;uniform vec3 ech;varying vec4 vc;varying float vt;'+
    'void main(){vec2 q=(p*ech.x+ech.yz)/res*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);'+
    'float t=max(s*ech.x,1.);gl_PointSize=t+1.;vt=t+1.;vc=c;}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER,
    'precision mediump float;varying vec4 vc;varying float vt;uniform float carre;'+
    'void main(){vec2 d=(gl_PointCoord-.5)*vt;float r=mix(length(d),max(abs(d.x),abs(d.y)),carre);'+
    'float a=vc.a*clamp(vt*.5-r,0.,1.);gl_FragColor=vec4(vc.rgb*a,a);}'));
  gl.linkProgram(prog); gl.useProgram(prog);
  const tampon = (nom, n, type, norm) => {
    const b = gl.createBuffer(), l = gl.getAttribLocation(prog, nom);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, norm, 0, 0);
    return b;
  };
  bP = tampon('p', 2, gl.FLOAT, false);
  bC = tampon('c', 4, gl.UNSIGNED_BYTE, true);
  bS = tampon('s', 1, gl.FLOAT, false);
  uRes = gl.getUniformLocation(prog, 'res');
  uEch = gl.getUniformLocation(prog, 'ech');
  uCarre = gl.getUniformLocation(prog, 'carre');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
if(gl){
  try{ preparerGL(); }catch(e){ gl = null; }
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', preparerGL);
}
if(!gl) g2 = cv.getContext('2d');

let ech = 1, ox = 0, oy = 0, dpr = 1;
function tailler(){
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr);
  ech = Math.min(w/W, h/H); ox = (w - W*ech)/2; oy = (h - H*ech)/2;
  document.documentElement.style.setProperty('--ech', ech);
  document.documentElement.style.setProperty('--ox', ox+'px');
  document.documentElement.style.setProperty('--oy', oy+'px');
}
addEventListener('resize', tailler); tailler();

/* ---------- souris : le nuage s'écarte sur son passage ---------- */
const souris = {x:-9999, y:-9999, vue:0};
addEventListener('pointermove', e => {
  souris.x = (e.clientX - ox)/ech; souris.y = (e.clientY - oy)/ech; souris.vue = performance.now();
});
document.addEventListener('pointerleave', () => { souris.x = souris.y = -9999; });

/* ---------- la boucle ---------- */
let scene = null, t0 = 0, avant = 0, ralenti = 0, remous = 1;
const etat = {t:0, images:0, ms:0};

function changer(sc, force){
  scene = sc; t0 = performance.now()/1000;
  remous = force === undefined ? 1 : force;
  if(sc && sc.forme) sc.forme(0);
}

function pas(dt, t){
  const vif = scene.vif || 1;                      // suivi plus serré pour les scènes qui bougent
  const amp = calme ? 0 : 900*remous*Math.exp(-t*2.1);
  const onde = calme ? 0 : (scene.onde === undefined ? 5 : scene.onde);
  const rc = 1 - Math.exp(-dt*(scene.teinte || 5));
  const mx = souris.x, my = souris.y, ray = scene.ecart === undefined ? 85 : scene.ecart, ray2 = ray*ray;
  const T = performance.now()/1000;
  for(let i=0, j=0; i<N; i++, j+=4){
    let m = (t - D[i]*remous)/0.8; m = m < 0 ? 0 : m > 1 ? 1 : m;
    const k = K[i]*vif*m*m*(3-2*m), c = 1.75*Math.sqrt(K[i]*vif);
    let ax = k*(TX[i]-X[i]) - c*VX[i], ay = k*(TY[i]-Y[i]) - c*VY[i];
    if(amp > 4){
      const u = X[i]*0.0061, v = Y[i]*0.0061;
      ax += amp*(Math.sin(v*2.1+T*0.7)+Math.cos(u*1.3-v*3.1))*(0.4+R[i]);
      ay += amp*(Math.cos(u*2.3-T*0.6)+Math.sin(v*1.7+u*2.7))*(0.4+R2[i]);
    }
    if(onde){
      ax += onde*10*Math.sin(T*(0.6+R[i])+R2[i]*50);
      ay += onde*10*Math.cos(T*(0.6+R2[i])+R[i]*50);
    }
    const dx = X[i]-mx, dy = Y[i]-my, d2 = dx*dx+dy*dy;
    if(d2 < ray2 && d2 > 0.01){
      const d = Math.sqrt(d2), f = (1-d/ray)*5200;
      ax += dx/d*f; ay += dy/d*f;
    }
    VX[i] += ax*dt; VY[i] += ay*dt;
    X[i] += VX[i]*dt; Y[i] += VY[i]*dt;
    C[j] += (TC[j]-C[j])*rc; C[j+1] += (TC[j+1]-C[j+1])*rc;
    C[j+2] += (TC[j+2]-C[j+2])*rc; C[j+3] += (TC[j+3]-C[j+3])*rc;
    S[i] += (TS[i]-S[i])*rc;
  }
}

function peindre(){
  const e = ech*dpr;
  if(gl){
    for(let i=0, j=0, l=0; i<N; i++, j+=2, l+=4){
      PB[j] = X[i]; PB[j+1] = Y[i];
      CB[l] = C[l]*255; CB[l+1] = C[l+1]*255; CB[l+2] = C[l+2]*255; CB[l+3] = C[l+3]*255;
    }
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uRes, cv.width, cv.height);
    gl.uniform3f(uEch, e, ox*dpr, oy*dpr);
    gl.uniform1f(uCarre, scene.carre ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, PB, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bC); gl.bufferData(gl.ARRAY_BUFFER, CB, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferData(gl.ARRAY_BUFFER, S, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, N);
  }else{
    g2.clearRect(0,0,cv.width,cv.height);
    for(let i=0; i<N; i+=4){                       // un point sur quatre, deux fois plus gros
      const l = i*4, t = Math.max(1.5, S[i]*e*2);
      if(C[l+3] < 0.03) continue;
      g2.fillStyle = 'rgba('+(C[l]*255|0)+','+(C[l+1]*255|0)+','+(C[l+2]*255|0)+','+C[l+3].toFixed(2)+')';
      g2.fillRect(X[i]*e+ox*dpr-t/2, Y[i]*e+oy*dpr-t/2, t, t);
    }
  }
}

function image(ms){
  requestAnimationFrame(image);
  if(!scene) return;
  const deb = performance.now();
  let dt = Math.min((ms-avant)/1000, 0.05); avant = ms;
  if(!(dt > 0)) dt = 0.016;
  const t = performance.now()/1000 - t0;
  etat.t = t;
  if(scene.vivante) scene.forme(t, dt);
  // deux demi-pas quand l'ordinateur peine : le ressort reste stable
  if(dt > 0.02){ pas(dt/2, t); pas(dt/2, t); } else pas(dt, t);
  peindre();
  etat.images++; etat.ms += (performance.now()-deb-etat.ms)*0.05;
}
requestAnimationFrame(image);

/* ---------- outils pour écrire une forme ---------- */
function hex(h){ const n = parseInt(h.slice(1),16); return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]; }
function mettre(i, x, y, c, a, s){
  TX[i] = x; TY[i] = y; const j = i*4;
  TC[j] = c[0]; TC[j+1] = c[1]; TC[j+2] = c[2]; TC[j+3] = a; TS[i] = s;
}
/* un texte devient une liste de points tirés dans l'encre des lettres */
function lettres(lignes, police, x, y, inter){
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', {willReadFrequently:true});
  g.font = police; g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
  if('fontStretch' in g) g.fontStretch = 'normal';
  lignes.forEach((l, i) => g.fillText(l, x, y + i*inter));
  const d = g.getImageData(0,0,W,H).data, P = [];
  for(let v=0; v<H; v++) for(let u=0; u<W; u++) if(d[(v*W+u)*4+3] > 120) P.push(u, v);
  const out = new Float32Array(N*2), n = P.length/2;
  if(!n) return out;
  for(let i=0;i<N;i++){                            // balayage régulier : aucune lettre trouée
    const q = Math.floor((i + 0.5)*n/N)*2;
    out[i*2] = P[q] + alea()-0.5; out[i*2+1] = P[q+1] + alea()-0.5;
  }
  for(let i=N-1;i>0;i--){                          // puis on mélange qui va où
    const k = Math.floor(alea()*(i+1)), a = out[i*2], b = out[i*2+1];
    out[i*2] = out[k*2]; out[i*2+1] = out[k*2+1]; out[k*2] = a; out[k*2+1] = b;
  }
  return out;
}

window.Nuage = {N, W, H, X, Y, VX, VY, TX, TY, C, TC, S, TS, R, R2, alea, gauss, hex, mettre, lettres,
  changer, souris, etat, calme, gl:!!gl,
  ecran:() => ({ech, ox, oy}), secouer:f => { t0 = performance.now()/1000; remous = f; }};
})();
