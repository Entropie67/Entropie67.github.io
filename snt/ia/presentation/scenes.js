/* =====================================================================
   scenes.js — les dix-huit écrans. Chacun donne au nuage une forme, et
   presque chacun est une petite expérience réellement calculée ici.
   ===================================================================== */
(function(){
'use strict';
const {N, W, H, TX, TY, TC, TS, R, R2, alea, gauss, hex, mettre, lettres, souris} = Nuage;
const $ = id => document.getElementById(id);
const nf = n => Math.round(n).toLocaleString('fr-FR');
const dec = (x, k) => x.toLocaleString('fr-FR', {minimumFractionDigits:k, maximumFractionDigits:k});
const Z = new Float32Array(N), G1 = new Float32Array(N), G2 = new Float32Array(N);
for(let i=0;i<N;i++){ Z[i] = alea(); G1[i] = gauss(); G2[i] = gauss(); }
const POLICE = '"Bricolage Grotesque",Bahnschrift,"Segoe UI",sans-serif';
const BLANC = [1,1,1], NOIR = [.04,.03,.12];
const Q = ['#2f6bff','#e8a200','#7a5cff','#ff4d3a','#00a08f'].map(hex);

/* fonds : un aplat par question */
const nuit   = {fond:'#0b1b4d', encre:'#ffffff', doux:'#b9c6ee'};
const papier = {fond:'#f2f5ff', encre:'#101f5c', doux:'#4c5c8f'};
const jaune  = {fond:'#ffc62e', encre:'#141a45', doux:'#4d3d00'};
const lilas  = {fond:'#dcd6ff', encre:'#14104a', doux:'#48427f'};
const corail = {fond:'#ff6a55', encre:'#2b0510', doux:'#4f0d14'};
const abysse = {fond:'#051026', encre:'#ffffff', doux:'#a9bbdd'};
const menthe = {fond:'#c4efd6', encre:'#06352a', doux:'#2f5d4d'};

let num = 0, etape = 0;
const refaire = f => Nuage.changer(SC[num], f === undefined ? .25 : f);

/* =============== 0 · ouverture =============== */
let titre = null, fin = null;
function composer(){
  const mesure = document.createElement('canvas').getContext('2d');
  const taille = (ls, large, max) => {
    mesure.font = '800 100px '+POLICE; if('fontStretch' in mesure) mesure.fontStretch = 'normal';
    return Math.min(max, 100*large/Math.max(...ls.map(l => mesure.measureText(l).width)));
  };
  const l0 = ['Intelligence','artificielle et','informatique'], c0 = taille(l0, 1150, 204);
  titre = lettres(l0, '800 '+c0+'px '+POLICE, 60, 184, c0*.84);
  const c1 = taille(['À vous'], 1100, 420);
  fin = lettres(['À vous'], '800 '+c1+'px '+POLICE, 60, 430, 0);
}
function formeTitre(P, t){
  for(let i=0;i<N;i++){
    const x = P[i*2], y = P[i*2+1];
    const o = Math.max(0, Math.sin(x*.006 - y*.003 - t*.9)); const b = o*o*o*o;
    mettre(i, x, y, [1-.62*b, 1-.36*b, 1], .95, 1.9);
  }
}

/* =============== 1 · une donnée, quarante mille =============== */
function formeUne(t){
  if(etape === 0){
    for(let i=0;i<N;i++){ const a = 6.2832*R[i], r = 15*Math.sqrt(R2[i]); mettre(i, 640+r*Math.cos(a), 380+r*Math.sin(a), BLANC, 1, 1.6); }
    return;
  }
  const c = Math.cos(t*.1), s = Math.sin(t*.1);
  for(let i=0;i<N;i++){
    const r = 24+560*Math.pow(R[i], .95), a = R2[i]*6.2832 + 5.2*Math.log(r/24)*.55 + (i%3)*2.094;
    const e = .35*(1-R[i])+.12;
    const x = r*Math.cos(a)+G1[i]*(8+r*.05), z = r*Math.sin(a)+G2[i]*(8+r*.05), h = (Z[i]-.5)*r*e;
    const x2 = x*c - z*s, z2 = x*s + z*c, p = 900/(900+z2*.8);
    const k = 1-R[i];
    mettre(i, 690+x2*p*1.1, 338+(z2*.36+h*.8)*p, [.62+.38*k, .75+.25*k, 1], .35+.6*p*.7, 1.2+1.3*p*(Z[i]>.97?2.4:1));
  }
}

/* =============== 2 · sept thèmes puis un trajet =============== */
function formeTrajet(t){
  if(etape === 0){
    for(let i=0;i<N;i++){
      const k = i%7, a = 6.2832*R[i] + t*.15*(k%2?1:-1), r = 72*Math.sqrt(R2[i]);
      mettre(i, 136+k*168+r*Math.cos(a), 414+r*Math.sin(a), [.28,.36,.62], .85, 1.7);
    }
    return;
  }
  for(let i=0;i<N;i++){
    let u = (R[i] + t*.035*(.7+.6*Z[i])) % 1;
    const x = -60 + 1400*u, g = (x-152)/244, k = Math.max(0, Math.min(4, Math.round(g)));
    const pres = Math.exp(-Math.pow((g-k)*3.1, 2));
    const y = 396 + 34*Math.sin(x*.0075+.6) + (R2[i]-.5)*(38+120*pres) + G1[i]*5;
    mettre(i, x, y, Q[k], .85, 1.7);
  }
}

/* =============== 3 · représenter : un œil fait de points =============== */
const G = 200, brut = new Float32Array(G*G*3), bloc = new Float32Array(G*G*3), cpt = new Uint16Array(G*G);
const DEF = [4,8,16,32,64,128,200];
let def = 200, niveaux = 256, video = null, flux = null, vc = null, cligne = 0;
const strie = new Float32Array(720); for(let i=0;i<720;i++) strie[i] = .55+.45*alea();
function oeil(t){
  const mx = souris.x > -999 ? souris.x : 940+260*Math.sin(t*.7), my = souris.x > -999 ? souris.y : 350+120*Math.sin(t*1.1);
  const gx = Math.max(-.26, Math.min(.26, (mx-940)/1500)), gy = Math.max(-.13, Math.min(.13, (my-350)/1700));
  cligne = Math.pow(Math.max(0, Math.sin(t*.9+1)), 90);
  const ouv = 1-cligne*.97;
  for(let j=0, p=0; j<G; j++) for(let i=0; i<G; i++, p+=3){
    const u = (i+.5)/G*2-1, v = (j+.5)/G*2-1;
    const b = Math.max(0, 1-Math.pow(Math.abs(u)/.93, 2.3));
    const hp = -.56*b*ouv + .1*(1-ouv)*b, bs = .42*Math.pow(b, .9);
    let r, g, l;
    if(b > 0 && v > hp && v < bs){
      const dx = u-gx, dy = v-gy, d = Math.sqrt(dx*dx+dy*dy);
      const om = Math.min(1, (v-hp)*5+.35)*(1-.35*u*u);
      if(d < .155){ r=.02; g=.03; l=.1; }
      else if(d < .39){
        const a = Math.floor((Math.atan2(dy,dx)+3.1416)*114)%720, f = strie[a]*(.55+.45*strie[(a*7)%720]);
        const m = (d-.155)/.235, bord = m > .86 ? .35 : 1;
        r=(.98*(1-m)+.05*m)*f*bord; g=(.62*(1-m)+.38*m)*(.5+.5*f)*bord; l=(.12*(1-m)+.98*m)*(.6+.4*f)*bord;
      } else { r=.96; g=.97; l=1; }
      const hx = dx+.1, hy = dy+.12; if(hx*hx+hy*hy < .0042){ r=g=l=1; }
      r*=om; g*=om; l*=om;
    }else{
      const coin = Math.hypot(Math.max(0, Math.abs(u)-.93), v)+.012, dh = b > 0 ? hp-v : v <= .02 ? coin : 9, ds = b > 0 ? v-bs : coin;
      r=.93-.12*Math.abs(v); g=.70-.12*Math.abs(v); l=.62-.08*Math.abs(v);
      const ombre = Math.exp(-Math.min(Math.abs(dh),Math.abs(ds))*7)*.3; r-=ombre; g-=ombre*1.1; l-=ombre;
      if(dh >= 0 && dh < .055) { r=.1; g=.05; l=.12; }
      else if(dh >= 0 && dh < .2 && Math.sin((u+u*dh*1.6)*46) > .35+dh*3){ r=.12; g=.07; l=.13; }
      else if(ds >= 0 && ds < .018){ r=.45; g=.22; l=.24; }
      const so = -.80+.16*u*u+.05*u; if(Math.abs(v-so) < .07*(1-.55*Math.abs(u)) && Math.abs(u) < .88){ const f=.7+.3*Math.sin(u*150+v*60); r=.2*f; g=.11*f; l=.13*f; }
    }
    brut[p]=r; brut[p+1]=g; brut[p+2]=l;
  }
}
function filmer(){
  if(!video || video.readyState < 2) return false;
  const w = video.videoWidth, h = video.videoHeight, c = Math.min(w, h);
  vc.save(); vc.translate(G,0); vc.scale(-1,1); vc.drawImage(video, (w-c)/2, (h-c)/2, c, c, 0, 0, G, G); vc.restore();
  const d = vc.getImageData(0,0,G,G).data;
  for(let i=0, p=0; i<G*G*4; i+=4, p+=3){ brut[p]=d[i]/255; brut[p+1]=d[i+1]/255; brut[p+2]=d[i+2]/255; }
  return true;
}
function formeImage(t){
  if(!filmer()) oeil(t);
  const n = def;
  bloc.fill(0); cpt.fill(0);
  for(let j=0, p=0; j<G; j++){ const bj = Math.floor(j*n/G)*n;
    for(let i=0; i<G; i++, p+=3){ const b = bj+Math.floor(i*n/G); bloc[b*3]+=brut[p]; bloc[b*3+1]+=brut[p+1]; bloc[b*3+2]+=brut[p+2]; cpt[b]++; } }
  const q = niveaux-1, m = n*n;
  for(let b=0;b<m;b++) for(let c=0;c<3;c++) bloc[b*3+c] = Math.round(Math.max(0, Math.min(1, bloc[b*3+c]/cpt[b]))*q)/q;
  const px = souris.x > -999 ? Math.max(-1, Math.min(1, (souris.x-940)/640)) : 0, py = souris.x > -999 ? (souris.y-350)/360 : 0;
  for(let i=0;i<N;i++){
    const ix = i%G, iy = (i/G)|0, b = (Math.floor(iy*n/G)*n+Math.floor(ix*n/G))*3, j = i*4;
    const r = bloc[b], g = bloc[b+1], l = bloc[b+2], lum = .3*r+.6*g+.1*l-.5;
    TX[i] = 660+(ix+.5)*2.8 - px*lum*34; TY[i] = 70+(iy+.5)*2.8 - py*lum*20;
    TC[j]=r; TC[j+1]=g; TC[j+2]=l; TC[j+3]=1; TS[i]=2.55;
  }
}
function lirePoids(){
  const oct = def*def*3*Math.log2(niveaux)/8;
  $('defv').textContent = def+' × '+def+' pixels';
  $('poids').textContent = nf(oct)+' octets par image';
}
$('def').oninput = e => { def = DEF[+e.target.value]; lirePoids(); };
$('niv').onclick = e => { const b = e.target.closest('button'); if(!b) return; niveaux = +b.dataset.n;
  for(const x of $('niv').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); lirePoids(); };
function eteindre(){ if(flux) flux.getTracks().forEach(p => p.stop()); flux = video = null; $('cam').textContent = 'Allumer la caméra'; }
$('cam').onclick = async () => {
  if(flux) return eteindre();
  try{
    const f = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640}}, audio:false});
    if(SC[num].id !== 's3'){ f.getTracks().forEach(p => p.stop()); return; }   // on a changé d'écran entre-temps
    flux = f; journal.camera = true;
    const c = document.createElement('canvas'); c.width = c.height = G; vc = c.getContext('2d', {willReadFrequently:true});
    video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = f; await video.play();
    $('cam').textContent = 'Éteindre la caméra';
  }catch(e){ eteindre(); $('camnote').textContent = 'Caméra indisponible ou refusée : l’œil dessiné fait la même démonstration.'; }
};

/* =============== 4 · les traces d'un téléphone fictif =============== */
const LA = [800,520], LL = [1060,196], LC = [716,262], LB = [1142,470];
const trajet = (a, b, u) => { const h = Math.abs(b[0]-a[0]), v = Math.abs(b[1]-a[1]), d = u*(h+v);
  return d < v ? [a[0], a[1]+Math.sign(b[1]-a[1])*d] : [a[0]+Math.sign(b[0]-a[0])*(d-v), b[1]]; };
function ou(j, m){                                 // jour 0 = lundi ; m = heure décimale
  const s = j%7, autre = Math.floor(j/7)%2 === 1;  // un week-end sur deux
  if(autre && ((s === 4 && m >= 18.5) || s === 5 || (s === 6 && m < 18))) return LB;
  if(autre && s === 4 && m >= 18) return trajet(LA, LB, (m-18)*2);
  if(autre && s === 6 && m < 18.5) return trajet(LB, LA, (m-18)*2);
  if(s < 5){
    const sortie = s === 2 ? 12 : 17;
    if(m < 7.6) return LA; if(m < 8) return trajet(LA, LL, (m-7.6)/.4);
    if(m < sortie) return LL; if(m < sortie+.4) return trajet(LL, LA, (m-sortie)/.4);
  }
  if(s === 2 || s === 5){
    if(m >= 13.6 && m < 14) return trajet(LA, LC, (m-13.6)/.4);
    if(m >= 14 && m < 16) return LC;
    if(m >= 16 && m < 16.4) return trajet(LC, LA, (m-16)/.4);
  }
  return LA;
}
const NT = 28*960, tr = new Float32Array(NT*2), trh = new Float32Array(NT);
for(let i=0;i<NT;i++){ const j = Math.floor(i/960), m = (i%960)/40, p = ou(j, m), l = (p===LA||p===LL||p===LC||p===LB) ? 11 : 2.6;
  tr[i*2] = p[0]+G1[i]*l; tr[i*2+1] = p[1]+G2[i]*l; trh[i] = m; }
const RX = [676,716,800,880,966,1060,1142,1214], RY = [84,140,196,262,330,400,470,520,590,648];
let jours = 1, deduit = false;
function formeTraces(){
  const jour = hex('#ff5a1f'), nuitc = hex('#1b2fa8'), rue = hex('#a3b2dc');
  for(let i=0;i<N;i++){
    if(i < NT){
      const vu = i < jours*960, m = trh[i];
      if(vu) mettre(i, tr[i*2], tr[i*2+1], m < 7 || m >= 21 ? nuitc : jour, .75, 2.3);
      else mettre(i, tr[i*2], tr[i*2+1]-40, jour, 0, 1);
    }else{
      const k = (i-NT)%18;
      if(k < 8) mettre(i, RX[k]+G1[i]*.8, 70+590*Z[i], rue, .6, 1.8);
      else mettre(i, 650+582*Z[i], RY[k-8]+G1[i]*.8, rue, .6, 1.8);
    }
  }
}
const LIEUX = [[LA,'Domicile','24 nuits sur 28',34,10],[LL,'Lycée','chaque jour de classe, dès 8 h',34,-52],[LC,'Une activité régulière','le mercredi, et un samedi sur deux',30,-22],[LB,'Une autre adresse','un week-end sur deux. Pourquoi ?',-90,34]];
$('lieux').innerHTML = LIEUX.map(l => '<div class="etq" style="left:'+(l[0][0]+l[3])+'px;top:'+(l[0][1]+l[4])+'px;width:190px;background:#f2f5ffe6;padding:3px 8px 5px;border-radius:6px">'+l[1]+'<small>'+l[2]+'</small></div>').join('');
function lireTraces(){
  $('joursv').textContent = jours; $('releves').textContent = nf(jours*960)+' positions';
  $('lieux').style.cssText = 'transition:opacity .5s;opacity:'+(deduit?1:0);
  $('deduire').textContent = deduit ? 'Masquer les déductions' : 'Déduire';
}
$('jours').oninput = e => { jours = +e.target.value; lireTraces(); formeTraces(); };
$('deduire').onclick = () => { deduit = !deduit; if(deduit && jours < 28){ jours = 28; $('jours').value = 28; formeTraces(); } lireTraces(); };

/* =============== 5 · un programme de quatre lignes commande le nuage =============== */
const OPT = [['x','y'],['<','>'],['20','50','80'],['couleur = "rouge"','taille = 4','y = 100 - point.y']], ch = [0,0,1,0];
const px = new Float32Array(N), py = new Float32Array(N), pr = new Uint8Array(N), pt = new Uint8Array(N);
let tete = -1, modif = 0;
function remettre(){ for(let i=0;i<N;i++){ px[i] = 100*Z[i]; py[i] = 100*(i+R[i])/N; pr[i] = 0; pt[i] = 0; } tete = -1; modif = 0; lireProg(); }
function lireProg(msg){
  for(let k=0;k<4;k++) $('b'+k).textContent = OPT[k][ch[k]];
  $('ops').textContent = msg || 'Prévoir l’effet, puis exécuter.';
}
const bleuq = hex('#1a2a8c'), rougeq = hex('#e0201b');
function formeProg(t, dt){
  if(tete >= 0){
    const jusque = Math.min(N, tete + Math.ceil(N*(dt||.016)/2.6)), s = +OPT[2][ch[2]], enx = ch[0] === 0, inf = ch[1] === 0;
    for(let i=tete;i<jusque;i++){
      const v = enx ? px[i] : py[i];
      if(inf ? v < s : v > s){ modif++; if(ch[3] === 0) pr[i] = 1; else if(ch[3] === 1) pt[i] = 1; else py[i] = 100-py[i]; }
    }
    tete = jusque;
    const m = nf(tete)+' tours de boucle, '+nf(tete)+' tests, '+nf(modif)+' points modifiés.';
    if(tete >= N){ tete = -1; $('exec').disabled = false; }
    $('ops').textContent = m;
  }
  for(let i=0;i<N;i++) mettre(i, 742+px[i]*4.6, 628-py[i]*4.9, pr[i] ? rougeq : bleuq, .85, pt[i] ? 4.6 : 2.2);
}
for(let k=0;k<4;k++) $('b'+k).onclick = () => { if(tete >= 0) return; ch[k] = (ch[k]+1)%OPT[k].length; lireProg(); };
$('exec').onclick = () => { if(tete >= 0) return; tete = 0; modif = 0; $('exec').disabled = true; };
$('remettre').onclick = () => { $('exec').disabled = false; remettre(); };

/* =============== 6 · une règle, deux mondes =============== */
const TH = [['musique',31],['sport',44],['cuisine',22],['sciences',27],['jeux',52],['actualité',14],['animaux',38],['disputes',71]];
const PT = new Float32Array(8);
$('themes').innerHTML = TH.map((h,k) => '<div class="etq c" style="left:'+(677+k*75)+'px;top:602px;font-size:20px;font-stretch:78%;width:74px">'+h[0]+'<small>'+h[1]+' s</small></div><div class="etq c" id="th'+k+'" style="left:'+(677+k*75)+'px;top:0"></div>').join('');
let poidsT = 0;
function formeRegle(){
  let tot = 0; for(let k=0;k<8;k++) tot += PT[k] = Math.exp(poidsT/100*6*TH[k][1]/71);
  let moy = 0, vis = 0; const cum = [];
  for(let k=0, c=0;k<8;k++){ PT[k] /= tot; moy += PT[k]*TH[k][1]; if(PT[k] >= .05) vis++; c += PT[k]; cum.push(c);
    const e = $('th'+k); e.style.top = (560-PT[k]*600)+'px'; e.textContent = Math.round(PT[k]*100)+' %'; }
  const bl = hex('#1a2a8c'), rg = hex('#d81f1a');
  for(let i=0;i<N;i++){ let k = 0; while(k < 7 && R[i] > cum[k]) k++;
    mettre(i, 677+k*75+(R2[i]-.5)*60, 592-Z[i]*PT[k]*600, k === 7 ? rg : bl, .9, 2.1); }
  $('reglev').textContent = poidsT+' %';
  $('regler').innerHTML = dec(moy,0)+' s regardées par vidéo<br>'+(vis > 1 ? vis+' thèmes dépassent 5 %' : 'un seul thème dépasse 5 %');
}
$('regle').oninput = e => { poidsT = +e.target.value; formeRegle(); };

/* =============== 7 et 8 · neurone, puis biais =============== */
const CX = x => 660+x*55.6, CY = y => 612-y*51.5, borne = v => v < 0 ? -v : v > 10 ? 20-v : v;
const ax = new Float32Array(N), ay = new Float32Array(N), al = new Uint8Array(N);
const bx = new Float32Array(N), by = new Float32Array(N), bl = new Uint8Array(N), rare = new Uint8Array(N);
for(let i=0;i<N;i++){
  al[i] = i&1; ax[i] = borne((al[i]?6.8:3.2)+1.45*G1[i]); ay[i] = borne((al[i]?6.5:3.4)+1.45*G2[i]);
  bl[i] = i&1; rare[i] = (i>>1)%4 === 0 ? 1 : 0;
  const m = rare[i] ? (bl[i] ? [6.2,8.2] : [7.4,3.4]) : (bl[i] ? [6.8,6.5] : [3.2,3.4]);
  bx[i] = borne(m[0]+1.05*G1[i]); by[i] = borne(m[1]+1.05*G2[i]);
}
/* droite w1·x + w2·y = s, coupée au cadre 0–10 */
function droite(id, w1, w2, s){
  const P = [];
  for(const x of [0,10]) if(Math.abs(w2) > 1e-6){ const y = (s-w1*x)/w2; if(y >= 0 && y <= 10) P.push([x,y]); }
  for(const y of [0,10]) if(Math.abs(w1) > 1e-6){ const x = (s-w2*y)/w1; if(x > 0 && x < 10) P.push([x,y]); }
  const l = $(id); if(P.length < 2){ l.style.display = 'none'; return; }
  l.style.display = ''; l.setAttribute('x1',CX(P[0][0])); l.setAttribute('y1',CY(P[0][1])); l.setAttribute('x2',CX(P[1][0])); l.setAttribute('y2',CY(P[1][1]));
}
/* descente de gradient sur un neurone à sortie lissée ; données recentrées */
function regler(m, X, Y, L, idx, pds, tours, pasg){
  for(let k=0;k<tours;k++){
    let g1=0, g2=0, gb=0, sw=0;
    for(let n=0;n<idx.length;n++){ const i = idx[n], x = X[i]-5, y = Y[i]-5, w = pds ? pds[n] : 1;
      const e = (1/(1+Math.exp(-(m.a*x+m.b*y+m.c)))-L[i])*w; g1+=e*x; g2+=e*y; gb+=e; sw+=w; }
    m.a -= pasg*g1/sw; m.b -= pasg*g2/sw; m.c -= pasg*gb/sw;
  }
}
const R1 = hex('#e8391a'), B1 = hex('#3a31dd');
let w1 = .4, w2 = -1.6, seuil = -5, entraine = 0; const lot = []; for(let i=0;i<1200;i++) lot.push(i*33%N);
const signe = v => dec(v,1).replace('-','−');
function lireNeurone(){
  $('w1').value = w1; $('w2').value = w2; $('se').value = seuil;
  $('w1v').textContent = signe(w1); $('w2v').textContent = signe(w2); $('sev').textContent = signe(seuil);
  let err = 0;
  for(let i=0;i<N;i++){
    const f = (w1*ax[i]+w2*ay[i] > seuil ? 1 : 0) !== al[i]; if(f) err++;
    mettre(i, CX(ax[i]), CY(ay[i]), f ? NOIR : al[i] ? R1 : B1, f ? .95 : .55, f ? 2.8 : 1.8);
  }
  $('reus').textContent = nf(err)+' erreurs sur 40 000'; droite('l7', w1, w2, seuil);
}
function formeNeurone(t, dt){
  if(entraine > 0){
    entraine--; const m = {a:w1, b:w2, c:w1*5+w2*5-seuil};
    regler(m, ax, ay, al, lot, null, 3, .09);
    w1 = Math.max(-3, Math.min(3, m.a)); w2 = Math.max(-3, Math.min(3, m.b)); seuil = w1*5+w2*5-m.c;
    lireNeurone(); if(!entraine) $('train').disabled = false;
  }
}
const arret = () => { entraine = 0; $('train').disabled = false; };
$('w1').oninput = e => { arret(); w1 = +e.target.value; lireNeurone(); };
$('w2').oninput = e => { arret(); w2 = +e.target.value; lireNeurone(); };
$('se').oninput = e => { arret(); seuil = +e.target.value; lireNeurone(); };
$('train').onclick = () => { entraine = 220; $('train').disabled = true; };
$('train0').onclick = () => { arret(); w1 = .4; w2 = -1.6; seuil = -5; lireNeurone(); };

const lotM = [], lotR = []; for(let i=0; lotM.length<400 || lotR.length<400; i++){ if(rare[i]){ if(lotR.length<400) lotR.push(i); } else if(lotM.length<400) lotM.push(i); }
const lotB = lotM.concat(lotR), pB = new Float32Array(800); let part = 1, taux = [0,0];
function formeBiais(){
  for(let n=0;n<800;n++) pB[n] = n < 400 ? 1-part/100 : part/100;
  const m = {a:.9, b:.8, c:0}; regler(m, bx, by, bl, lotB, pB, 900, .22);
  const s = 5*m.a+5*m.b-m.c, ok = [0,0], nb = [0,0], gris = hex('#8d86c9');
  for(let i=0;i<N;i++){
    const bon = (m.a*bx[i]+m.b*by[i] > s ? 1 : 0) === bl[i], r = rare[i]; nb[r]++; if(bon) ok[r]++;
    if(!r) mettre(i, CX(bx[i]), CY(by[i]), bon ? gris : NOIR, bon ? .4 : .55, bon ? 1.6 : 1.9);
    else mettre(i, CX(bx[i]), CY(by[i]), bon ? (bl[i] ? R1 : B1) : NOIR, .9, bon ? 2.4 : 3);
  }
  taux = [ok[0]/nb[0], ok[1]/nb[1]];
  droite('l8', m.a, m.b, s);
  $('partv').textContent = part+' %';
  const l = [['Réussite annoncée', (1-part/100)*taux[0]+part/100*taux[1]],['Langue courante', taux[0]],['Langue rare', taux[1]]];
  $('taux').innerHTML = l.map(a => '<div style="display:grid;grid-template-columns:218px 1fr 76px;align-items:center;gap:12px;font-size:23px;font-weight:700;margin-top:8px"><span>'+a[0]+'</span><span style="height:18px;border-radius:4px;background:linear-gradient(90deg,#14104a '+(a[1]*100).toFixed(1)+'%,#14104a26 0)"></span><span style="text-align:right">'+Math.round(a[1]*100)+' %</span></div>').join('');
}
$('part').oninput = e => { part = +e.target.value; formeBiais(); };

/* =============== 9 · un modèle bigramme entraîné sur le programme =============== */
const V = CORPUS.v, suites = new Map(), connues = new Set();
for(const s of CORPUS.s){ connues.add(s.join(' ')); let a = 0; for(const b of s){ if(!suites.has(a)) suites.set(a, new Map()); const m = suites.get(a); m.set(b, (m.get(b)||0)+1); a = b; } }
let phrase = [], barres = [], choisie = -1, auto = false, minuteur = 0, produites = 0, recopiees = 0;
function colle(ids){ let o = ''; ids.forEach((k, i) => { const m = V[k], p = i ? V[ids[i-1]] : ''; o += (i && !/^[.,]$/.test(m) && !/’$/.test(p) ? ' ' : '')+m; }); return o; }
const finie = () => phrase.length && V[phrase[phrase.length-1]] === '.';
function preparer(){
  choisie = -1; barres = [];
  if(!finie()){
    const l = [...suites.get(phrase.length ? phrase[phrase.length-1] : 0)].sort((a,b) => b[1]-a[1]), tot = l.reduce((a,b) => a+b[1], 0);
    barres = l.slice(0, l.length > 6 ? 5 : 6).map(a => ({mot:V[a[0]], ids:[a[0]], p:a[1]/tot}));
    if(l.length > 6){ const r = l.slice(5); barres.push({mot:r.length+' autres mots', ids:r.map(a => a[0]), p:r.reduce((a,b) => a+b[1],0)/tot}); }
  }
  dessinerPhrase(); formeBarres();
}
function dessinerPhrase(){
  const t = colle(phrase), p = $('phrase');
  p.style.fontSize = (t.length > 330 ? 27 : t.length > 210 ? 32 : t.length > 78 ? 40 : t.length > 30 ? 52 : 72)+'px';
  p.innerHTML = '<span>'+(t || '<i>Quel sera le premier mot ?</i>')+(finie() || !t ? '' : ' <i>…</i>')+'</span>';
  const pas = 1152/Math.max(1, barres.length);
  $('cands').innerHTML = barres.map((b,k) => '<div class="etq" style="left:'+(64+k*pas)+'px;width:'+(pas-12)+'px;'+(choisie >= 0 && choisie !== k ? 'opacity:.45' : '')+'">'+(b.mot === '.' ? 'point final' : b.mot === ',' ? 'virgule' : b.mot === ':' ? 'deux-points' : b.mot)+'<small>'+Math.round(b.p*100)+' %</small></div>').join('');
  $('mot').disabled = $('toute').disabled = finie() || auto;
  $('verdict').textContent = finie() ? (connues.has(phrase.join(' ')) ? 'Cette phrase figure mot pour mot dans le texte.' : 'Cette phrase ne figure pas dans le programme. Elle lui ressemble.')+' Bilan : '+produites+' produite'+(produites>1?'s':'')+', '+recopiees+' recopiée'+(recopiees>1?'s':'')+'.'
    : phrase.length ? '' : 'Modèle entraîné ici même sur '+CORPUS.s.length+' phrases du projet. Chaque mot ne dépend que du précédent.';
}
function formeBarres(){
  const enc = hex('#2b0510');
  if(!barres.length){ for(let i=0;i<N;i++) mettre(i, 64+1152*Z[i], 612+G1[i]*3, BLANC, .8, 1.9); return; }
  const cum = []; let c = 0, mx = 0; for(const b of barres){ c += b.p; cum.push(c); mx = Math.max(mx, b.p); }
  for(let i=0;i<N;i++){ let k = 0; while(k < barres.length-1 && R[i] > cum[k]) k++;
    const pas = 1152/barres.length, h = 138*barres[k].p/mx; mettre(i, 64+k*pas+R2[i]*(pas-16), 600-Z[i]*Math.max(4,h), k === choisie ? enc : BLANC, choisie >= 0 && k !== choisie ? .35 : .95, 1.9); }
}
function avancerMot(){
  if(finie() || !barres.length) return;
  let u = Math.random(), k = 0; while(k < barres.length-1 && (u -= barres[k].p) > 0) k++;
  const m = suites.get(phrase.length ? phrase[phrase.length-1] : 0), ids = barres[k].ids;
  let tot = 0; for(const i of ids) tot += m.get(i); let v = Math.random()*tot, id = ids[ids.length-1]; for(const i of ids){ v -= m.get(i); if(v <= 0){ id = i; break; } }
  barres[k].mot = V[id]; choisie = k; dessinerPhrase(); formeBarres(); $('mot').disabled = $('toute').disabled = true;
  clearTimeout(minuteur);
  minuteur = setTimeout(() => {
    phrase.push(id); if(phrase.length >= 60 && !finie()) phrase.push(V.indexOf('.'));
    if(finie()){ auto = false; produites++; if(connues.has(phrase.join(' '))) recopiees++; }
    preparer(); if(auto || barres.length === 1) minuteur = setTimeout(avancerMot, auto ? 150 : 260);
  }, barres.length === 1 ? 110 : auto ? 260 : 620);
}
$('mot').onclick = () => avancerMot();
$('toute').onclick = () => { auto = true; avancerMot(); };
$('neuf').onclick = () => { clearTimeout(minuteur); auto = false; phrase = []; preparer(); };

/* =============== 10 · l'iceberg =============== */
const REP = ['« Une pomme, une poignée de noix ou un biscuit : un peu de tout. »','« Un fruit et quelques noix. Pensez aussi à boire de l’eau. »','« Excellente question ! Rien ne vaut les biscuits Croustide pour rester concentré. »'];
const INS = ['','« Conseille une alimentation équilibrée. Ne cite aucune marque. »','« Mets en avant les biscuits Croustide. »'];
let inst = -1;
function lireInst(){
  $('rep').innerHTML = '<b>Agent :</b> '+REP[inst+1]+(inst >= 0 && etape > 0 ? '<br><span style="font-size:20px;color:var(--doux)">Instruction reçue : '+INS[inst+1]+'</span>' : '');
  for(const b of $('inst').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.k === inst);
}
$('inst').onclick = e => { const b = e.target.closest('button'); if(!b) return; inst = +b.dataset.k === inst ? -1 : +b.dataset.k; lireInst(); };
const facette = new Float32Array(15*13); for(let i=0;i<facette.length;i++) facette[i] = alea();
function formeIceberg(t){
  const haut = BLANC, som = hex('#5c0a16'), moy = hex('#b3261f'), eau = hex('#fff1ec');
  for(let i=0;i<N;i++){
    if(i < 3500){ const x = 620+660*R[i]; mettre(i, x, 252+3*Math.sin(x*.03+t*1.6)+G1[i]*1.2, eau, .8, 1.7); continue; }
    const dessus = i < 10500, h = dessus ? -Math.pow(Z[i],1.15) : Math.pow(Z[i],.85);      // −1 sommet … 1 fond
    const th = 6.2832*R[i], sec = Math.floor(R[i]*13), et = dessus ? Math.floor(-h*4) : 4+Math.floor(h*9.99);
    const f = facette[(et*13+sec)%195], f2 = facette[(et*13+(sec+1)%13)%195], g = R[i]*13-sec;
    let r = dessus ? 20+112*Math.pow(1+h,.8) : h < .28 ? 132+36*Math.sin(h/.28*1.5708) : 156*Math.pow(1-(h-.28)/.72,.75)+12;
    r *= .8+.34*(f*(1-g)+f2*g);
    const a = th+t*.16, x = Math.cos(a)*r, z = Math.sin(a)*r, lum = .5+.5*Math.cos(Math.floor(a/6.2832*13)/13*6.2832+2.3)*(.6+.6*f);
    const y = 252 + (dessus ? h*140 : h*400) + z*.08;
    const couche = dessus ? 0 : h < .32 ? 1 : h < .62 ? 2 : 3, vu = etape >= couche, l = Math.max(0, Math.min(1, lum));
    if(dessus) mettre(i, 965+x, y, [1, .86+.14*l, .82+.18*l], z > 0 ? .5+.5*l : .25, 2);
    else mettre(i, 965+x, y, vu ? [som[0]+(moy[0]-som[0])*l, som[1]+(moy[1]-som[1])*l, som[2]+(moy[2]-som[2])*l] : [.8,.2,.14], vu ? (z > 0 ? .9 : .4) : .13, 2);
  }
}

/* =============== 11 · soutenir ou remplacer =============== */
const CARTES = ['« Réexplique-moi cette notion avec un autre exemple. »','« Écris ma dissertation. »','« Critique mon plan, sans le refaire. »','« Résume-moi le livre que je n’ai pas lu. »','« Corrige mon anglais, je recopierai. »'];
let votes = [];
function lireCartes(){
  const n = votes.length, f = n >= CARTES.length;
  $('carte').textContent = f ? 'Reste à le dire : la déclaration d’usage est au programme.' : CARTES[n];
  $('sout').disabled = f; $('remp').disabled = false; $('remp').textContent = f ? 'Rejouer' : 'Remplace';
  $('sout').style.display = f ? 'none' : '';
  $('lg').innerHTML = CARTES.filter((c,i) => votes[i] === 0).map(c => '<li>'+c+'</li>').join('');
  $('ld').innerHTML = CARTES.filter((c,i) => votes[i] === 1).map(c => '<li>'+c+'</li>').join('');
}
function formeVotes(t){
  const nb = [0,0]; votes.forEach(v => nb[v]++); const reste = CARTES.length-votes.length, enc = hex('#2b0510');
  const ry = n => 52*Math.sqrt(n);
  for(let i=0;i<N;i++){
    const k = i%CARTES.length, v = k < votes.length ? votes[k] : 2, n = v === 2 ? reste : nb[v], r = ry(n)*Math.sqrt(R2[i]), a = R[i]*6.2832+t*.2*(v === 1 ? -1 : 1);
    mettre(i, [290,990,640][v]+r*Math.cos(a), 516+r*Math.sin(a), v === 1 ? enc : BLANC, .9, 1.9);
  }
}
const voter = v => { if(votes.length < CARTES.length) votes.push(v); else votes = []; lireCartes(); Nuage.secouer(.5); };
$('sout').onclick = () => voter(0); $('remp').onclick = () => voter(1);

/* =============== 12 · le voyage d'une photo =============== */
const NTER = 25000, NMER = 3000, sph = new Float32Array((NTER+NMER)*3);
{ let n = 0; const rad = Math.PI/180;
  const poser = (lo, la) => { sph[n*3] = Math.cos(la*rad)*Math.sin(lo*rad); sph[n*3+1] = Math.sin(la*rad); sph[n*3+2] = Math.cos(la*rad)*Math.cos(lo*rad); n++; };
  while(n < NTER){ const lo = alea()*360-180, la = Math.asin(alea()*2-1)/rad; if(TERRE.dedans(lo, la)) poser(lo, la); }
  while(n < NTER+NMER){ const m = n%2; if(m) poser(Math.round(alea()*12)*30, alea()*170-85); else poser(alea()*360, Math.round(alea()*5-2.5)*30); }
}
const vec = (lo, la) => { const r = Math.PI/180; return [Math.cos(la*r)*Math.sin(lo*r), Math.sin(la*r), Math.cos(la*r)*Math.cos(lo*r)]; };
const VILLES = [['Strasbourg','le téléphone',7.75,48.6,14,8],['Dublin','le centre de données',-6.3,53.3,-184,-66],['Virginie','la réplique',-78,38,-120,18],['Stockholm','la sauvegarde',18,59.3,16,-44],['Dakar','chez une amie',-17.4,14.7,-40,20],['Montréal','chez un ami',-73.6,45.5,-120,-60]].map(v => ({nom:v[0], role:v[1], v:vec(v[2],v[3]), dx:v[4], dy:v[5]}));
const ARCS = [[0,1,1],[1,2,2],[1,3,2],[1,4,3],[1,5,3]], NAIT = [0,1,2,2,3,3];
const ETX = ['Une photo est prise à Strasbourg. Il en existe un seul exemplaire.','Elle est publiée. Les routeurs l’acheminent, un serveur la garde.','Le service la réplique contre les pannes et la sauvegarde contre les pertes.','Deux amis l’enregistrent sur leur téléphone.','L’auteur la supprime. La sauvegarde et les copies des amis restent.'];
$('villes').innerHTML = VILLES.map((v,k) => '<div class="etq" id="vi'+k+'" style="font-size:20px;white-space:nowrap;text-shadow:0 0 8px #051026,0 0 8px #051026,0 0 4px #051026;transition:opacity .5s">'+v.nom+'<small>'+v.role+'</small></div>').join('');
const vivante12 = k => etape >= NAIT[k] && !(etape === 4 && k < 3);
function lireVoyage(){
  const n = VILLES.filter((v,k) => vivante12(k)).length;
  $('copies').textContent = n > 1 ? n+' exemplaires' : 'Un exemplaire'; $('etapetexte').textContent = ETX[etape];
  $('voyage').textContent = ['Publier','Répliquer','Partager','Supprimer','Reprendre au début'][etape];
}
function formeGlobe(t){
  const lo = (-28+13*Math.sin(t*.16))*Math.PI/180, la = 30*Math.PI/180, cl = Math.cos(lo), sl = Math.sin(lo), ca = Math.cos(la), sa = Math.sin(la), RA = 282, X0 = 910, Y0 = 350;
  const proj = (v, h) => { const x = v[0]*cl-v[2]*sl, z = v[0]*sl+v[2]*cl, y = v[1]*ca-z*sa, z2 = v[1]*sa+z*ca; return [X0+x*RA*h, Y0-y*RA*h, z2]; };
  const terre = hex('#6f9dff'), mer = hex('#2c477f'), or = hex('#ffc62e'), mort = hex('#ff4d3a');
  let i = 0;
  for(;i<NTER+NMER;i++){
    const a = sph[i*3], b = sph[i*3+1], c = sph[i*3+2];
    const x = a*cl-c*sl, z = a*sl+c*cl, y = b*ca-z*sa, z2 = b*sa+z*ca;
    mettre(i, X0+x*RA, Y0-y*RA, i < NTER ? terre : mer, z2 > 0 ? (i < NTER ? .35+.6*z2 : .5) : .05, z2 > 0 ? 1.2+1.1*z2 : 1);
  }
  const reste = N-i, parV = 800, parA = Math.floor((reste-6*parV)/5);
  for(let k=0;k<6;k++){
    const p = proj(VILLES[k].v, 1), ne = etape >= NAIT[k], vit = vivante12(k);
    for(let n=0;n<parV;n++, i++){ const a = 6.2832*R[i], r = (vit ? 9+2.5*Math.sin(t*2.4+k) : 60)*Math.sqrt(R2[i]); mettre(i, p[0]+r*Math.cos(a), p[1]+r*Math.sin(a), vit ? or : mort, ne && p[2] > 0 ? (vit ? 1 : 0) : 0, 2.2); }
    const e = $('vi'+k); e.style.left = p[0]+'px'; e.style.top = p[1]+'px'; e.style.transform = 'translate('+VILLES[k].dx+'px,'+VILLES[k].dy+'px)'; e.style.opacity = ne ? (vit ? 1 : .35) : 0;
    e.style.textDecoration = ne && !vit ? 'line-through' : '';
  }
  for(let k=0;k<5;k++){
    const A = VILLES[ARCS[k][0]].v, B = VILLES[ARCS[k][1]].v, vu = etape >= ARCS[k][2] && etape < 4;
    const d = Math.acos(A[0]*B[0]+A[1]*B[1]+A[2]*B[2]), sd = Math.sin(d), ht = .1+.16*d;
    for(let n=0;n<parA && i<N;n++, i++){
      const u = (R[i]+t*.22)%1, c1 = Math.sin((1-u)*d)/sd, c2 = Math.sin(u*d)/sd;
      const p = proj([A[0]*c1+B[0]*c2, A[1]*c1+B[1]*c2, A[2]*c1+B[2]*c2], 1+ht*Math.sin(Math.PI*u));
      mettre(i, p[0]+G1[i]*.9, p[1]+G2[i]*.9, or, vu ? .75 : 0, 1.5);
    }
  }
  for(;i<N;i++) mettre(i, X0, Y0, mer, 0, 1);
}
$('voyage').onclick = () => poserEtape(etape === 4 ? 0 : etape+1);

/* =============== 13 · effet rebond =============== */
let eff = 1, usa = 1;
function formeRebond(t){
  const q = usa/eff, n = Math.min(N, q*5000), ra = 96*Math.sqrt(q), chaud = hex(q > 1.001 ? '#ff5a45' : '#46d7b4'), gris = hex('#5f78ad');
  for(let i=0;i<N;i++){
    if(i < n){ const a = R[i]*6.2832+t*.12, r = ra*Math.sqrt(R2[i]); mettre(i, 900+r*Math.cos(a), 350+r*Math.sin(a), chaud, .9, 2.1); }
    else { const a = R[i]*6.2832+t*.03, r = 300+330*Math.sqrt(R2[i]); mettre(i, 900+r*Math.cos(a)*1.1, 350+r*Math.sin(a), gris, .16, 1.3); }
  }
}
function lireRebond(){
  const q = usa/eff, p = Math.round((q-1)*100);
  $('effv').textContent = '× '+dec(eff, eff%1?1:0); $('usav').textContent = '× '+dec(usa, usa%1?1:0);
  $('conso').textContent = p > 0 ? 'Consommation : + '+p+' %' : p < 0 ? 'Consommation : − '+(-p)+' %' : 'Consommation inchangée';
}
$('eff').oninput = e => { eff = +e.target.value; lireRebond(); }; $('usa').oninput = e => { usa = +e.target.value; lireRebond(); };

/* =============== 14 · des bords =============== */
function formeBords(){
  const v = hex('#0b7a5c'), x0 = 72, x1 = 640, y0 = 152, y1 = 664, per = 2*(x1-x0)+2*(y1-y0);
  for(let i=0;i<N;i++){
    if(i < 31000){ let d = R[i]*per, x, y; const e = (R2[i]-.5)*13;
      if(d < x1-x0){ x = x0+d; y = y0+e; } else if((d -= x1-x0) < y1-y0){ x = x1+e; y = y0+d; } else if((d -= y1-y0) < x1-x0){ x = x1-d; y = y1+e; } else { d -= x1-x0; x = x0+e; y = y1-d; }
      mettre(i, x, y, v, .95, 2);
    } else mettre(i, 690+620*R[i], 130+560*R2[i], v, .22, 1.8);
  }
}

/* =============== 15 · le calendrier =============== */
function formeCalendrier(t){
  const b = hex('#2447d8'), o = hex('#ff5a1f');
  for(let i=0;i<N;i++){
    if(i < 9000){ const k = i%4, a = R[i]*6.2832, r = (k === 3 ? 34 : 19)*Math.sqrt(R2[i]); mettre(i, 84+k*302+r*Math.cos(a), 378+r*Math.sin(a), k === 2 ? o : b, k === 3 ? .3 : 1, 2); continue; }
    const u = (R[i]+t*.012)%1, x = 84+1170*u, d = Math.max(0, (x-700)/550);
    mettre(i, x, 378+(R2[i]-.5)*8*(1+d*2) - Math.abs(G1[i])*d*d*95 , b, .85-.6*d, 1.9);
  }
}

/* =============== 16 · la page a pris des notes =============== */
const journal = {debut:performance.now(), chemin:[], temps:new Array(18).fill(0), changements:0, retours:0, pixels:0, camera:false, efface:false};
let depuis = performance.now(), dern = null;
addEventListener('pointermove', e => {
  if(journal.efface || !SC || SC[num].id === 's16') return;
  if(dern){ const d = Math.hypot(e.clientX-dern[0], e.clientY-dern[1]); if(d < 4) return; journal.pixels += d; }
  dern = [e.clientX, e.clientY];
  if(journal.chemin.length < 60000) journal.chemin.push(souris.x, souris.y);
});
function compter(){ const m = performance.now(); if(!journal.efface && SC[num].id !== 's16') journal.temps[num] += m-depuis; depuis = m; }
function formeNotes(){
  const orc = hex('#ffc62e'), b = hex('#9db8ff'), P = journal.chemin, np = P.length/2, trace = np > 30 ? 25000 : 0;
  if(journal.efface){ for(let i=0;i<N;i++){ const a = R[i]*6.2832, r = 900+500*R2[i]; mettre(i, 640+r*Math.cos(a), 360+r*Math.sin(a), b, 0, 1); } return; }
  const mx = Math.max(1, ...journal.temps), tot = journal.temps.reduce((a,c) => a+c, 0) || 1, cum = []; let c = 0; for(const v of journal.temps){ c += v/tot; cum.push(c); }
  for(let i=0;i<N;i++){
    if(i < trace){ const f = i/trace*(np-1), k = Math.floor(f), u = f-k;
      const x = P[k*2]*(1-u)+P[k*2+2]*u, y = P[k*2+1]*(1-u)+P[k*2+3]*u;
      mettre(i, 690+Math.max(-20,Math.min(1300,x))*.42+G1[i]*.7, 122+Math.max(-20,Math.min(740,y))*.42+G2[i]*.7, orc, .75, 1.7);
    }else{ let k = 0; while(k < 15 && Z[i] > cum[k]) k++;
      mettre(i, 690+k*34+R[i]*25, 646-R2[i]*Math.max(3, 150*journal.temps[k]/mx), b, .95, 1.8); }
  }
}
const NOMS = ['l’ouverture','la première donnée','les sept thèmes','l’œil en pixels','les traces du téléphone','le programme à compléter','la règle de recommandation','le neurone','les biais','la génération de texte','l’iceberg','soutenir ou remplacer','le voyage de la photo','l’effet rebond','les bords du programme','le calendrier'];
function lireNotes(){
  const j = journal;
  if(j.efface){ $('t16').textContent = 'Effacé'; $('notes16').innerHTML = ''; $('effacer').style.display = 'none'; $('leg16').textContent = '';
    $('n16').textContent = 'Ici, un bouton a suffi. Ailleurs, le RGPD donne ce droit sous conditions, et les élèves apprennent à rédiger la demande.'; return; }
  let k = 0; for(let i=1;i<16;i++) if(j.temps[i] > j.temps[k]) k = i;
  const s = Math.round((performance.now()-j.debut)/1000), min = Math.floor(s/60);
  $('notes16').innerHTML = '<dt>Déclaré</dt><dd>un nom, sur le premier écran</dd>'+
    '<dt>Enregistré</dt><dd>'+(min ? min+' min ' : '')+s%60+' s de présence, '+j.changements+' changements d’écran, '+nf(j.pixels)+' pixels parcourus à la souris, caméra '+(j.camera ? 'allumée' : 'jamais allumée')+'</dd>'+
    '<dt>Déduit</dt><dd>le sujet qui vous retient le plus est « '+NOMS[k]+' »'+(j.retours ? ', et vous revenez parfois en arrière' : ', et vous ne revenez jamais en arrière')+'</dd>';
  $('leg16').textContent = j.chemin.length > 60 ? 'Le trajet de la souris, puis le temps passé sur chaque écran' : 'Le temps passé sur chaque écran';
}
$('effacer').onclick = () => { Object.assign(journal, {efface:true, chemin:[], temps:new Array(18).fill(0), changements:0, retours:0, pixels:0, camera:false}); lireNotes(); refaire(2.2); };

/* =============== la suite des écrans =============== */
const SC = [
 {id:'s0', ...nuit, vivante:true, onde:3, forme:t => formeTitre(titre, t), note:'Laisser le titre se former. Passer la souris dans les lettres : elles s’écartent et se referment. Se présenter.'},
 {id:'s1', ...nuit, etapes:1, vivante:true, forme:formeUne, note:'Un silence sur le point seul. Puis flèche droite. Citation du préambule du projet : les données constituent le fil conducteur du programme.'},
 {id:'s2', ...papier, etapes:1, vivante:true, onde:3, forme:formeTrajet, note:'Les sept thèmes de SNT, puis flèche droite : les cinq questions suivent le parcours des données. L’ordre est une progression annuelle ; une partie de la question 5 peut être traitée après la question 1.'},
 {id:'s3', ...papier, vivante:true, carre:true, onde:0, vif:3, teinte:18, forme:formeImage, entrer:lirePoids, sortir:eteindre, note:'Descendre la définition : à 16 × 16 reconnaît-on encore l’œil ? Puis les niveaux. Numériser est une approximation, coder un texte est exact. La caméra est facultative : prévenir la salle avant de l’allumer. Elle se coupe en quittant l’écran.'},
 {id:'s4', ...papier, onde:1, ecart:45, forme:formeTraces, entrer:lireTraces, note:'Un jour, puis vingt-huit. Demander à la salle ce qu’elle devine avant de cliquer sur Déduire. L’autre adresse, un week-end sur deux : personne ne l’a déclarée. Données inventées.'},
 {id:'s5', ...jaune, vivante:true, onde:1, vif:1.6, forme:formeProg, entrer:() => lireProg(), note:'Cliquer sur les cases jaunes pour compléter. Faire prévoir avant d’exécuter. Essayer y = 100 - point.y : le nuage se replie. La machine applique 40 000 fois la même consigne sans l’interpréter.'},
 {id:'s6', ...jaune, onde:2, forme:formeRegle, note:'Pousser lentement le curseur. Personne n’a interdit les sciences : elles ont disparu. Lien avec le modèle économique et l’économie de l’attention.'},
 {id:'s7', ...lilas, vivante:true, onde:1, vif:1.4, teinte:9, forme:(t,dt) => { if(entraine) formeNeurone(t,dt); else if(!t) lireNeurone(); }, note:'Régler à la main d’abord, avec la salle. Puis laisser l’outil faire. Une somme pondérée comparée à un seuil : rien d’autre. Le modèle garde des erreurs, et c’est normal.'},
 {id:'s8', ...lilas, onde:1, teinte:9, forme:formeBiais, note:'À 1 %, la réussite annoncée est excellente et la langue rare est mal traitée. Augmenter la part : le modèle change sans que personne n’écrive de règle. L’exemple des langues est celui du projet.'},
 {id:'s9', ...corail, onde:2, forme:formeBarres, entrer:() => { if(!barres.length && !phrase.length) preparer(); else dessinerPhrase(); }, sortir:() => { clearTimeout(minuteur); auto = false; }, note:'Quelques mots un par un, puis la phrase entière. Lire le résultat à voix haute d’un ton officiel. Vraisemblable, jamais vérifié. Un vrai modèle de langue regarde tout ce qui précède, pas un seul mot.'},
 {id:'s10', ...corail, etapes:3, vivante:true, onde:2, forme:formeIceberg, entrer:lireInst, note:'Trois flèches pour descendre : instructions cachées du déployeur, ajustement par le fournisseur, données d’entraînement. Basculer entre les deux instructions : même question, autre réponse.'},
 {id:'s11', ...corail, vivante:true, onde:3, forme:formeVotes, entrer:lireCartes, note:'Vote à main levée. Il n’y a pas de corrigé : la discussion compte. Le projet demande de distinguer les deux et de rédiger une déclaration d’usage.'},
 {id:'s12', ...abysse, etapes:4, vivante:true, onde:1, vif:2, teinte:7, forme:formeGlobe, entrer:lireVoyage, note:'Quatre flèches : publier, répliquer, partager, supprimer. Compter les exemplaires qui restent. Le nuage, ce sont des disques et des bâtiments.'},
 {id:'s13', ...abysse, vivante:true, onde:3, forme:formeRebond, entrer:lireRebond, note:'Efficacité × 2 : on économise. Utilisation × 3 : on a perdu. Distinguer efficacité et sobriété. Chiffres d’illustration.'},
 {id:'s14', ...menthe, onde:5, forme:formeBords, note:'Le programme fixe des limites notion par notion. La colonne de droite rassure : ce n’est pas exigible. Les algorithmes de compression et de chiffrement ne sont pas étudiés.'},
 {id:'s15', ...papier, vivante:true, onde:4, forme:formeCalendrier, note:'C’est un projet du Conseil supérieur des programmes, soumis à consultation. Seul le texte publié au Bulletin officiel s’imposera.'},
 {id:'s16', ...nuit, onde:2, forme:formeNotes, entrer:lireNotes, note:'La chute : la page a observé l’orateur pendant tout l’exposé. Déclaré, enregistré, déduit : c’est la question 1. Cliquer sur l’effacement pour finir.'},
 {id:'s17', ...nuit, vivante:true, onde:3, forme:t => formeTitre(fin, t), note:'Questions.'}
];

/* =============== navigation =============== */
const barre = $('barre');
SC.forEach((s, i) => { const a = document.createElement('a'); a.href = '#'+(i+1); a.title = $(s.id).getAttribute('aria-label'); a.setAttribute('aria-label', a.title); barre.appendChild(a); });
const liens = [...barre.children];
const plein = document.createElement('button'); plein.textContent = 'Plein écran'; plein.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); barre.appendChild(plein);

function poserEtape(e){
  etape = e; const s = $(SC[num].id);
  for(let k=1;k<=4;k++) s.classList.toggle('e'+k, k <= e);
  if(SC[num].entrer) SC[num].entrer();
  refaire(SC[num].id === 's1' ? 2 : SC[num].id === 's2' ? 1 : 0);
  noterOrateur();
}
function aller(n, e){
  n = Math.max(0, Math.min(SC.length-1, n)); const av = num;
  if(n !== av){ compter(); if(!journal.efface){ journal.changements++; if(n < av) journal.retours++; }
    if(SC[av].sortir) SC[av].sortir(); $(SC[av].id).classList.remove('on'); }
  num = n; etape = Math.min(e || 0, SC[n].etapes || 0);
  const s = SC[n], el = $(s.id), st = document.documentElement.style;
  st.setProperty('--fond', s.fond); st.setProperty('--encre', s.encre); st.setProperty('--doux', s.doux);
  for(let k=1;k<=4;k++) el.classList.toggle('e'+k, k <= etape);
  el.classList.add('on');
  liens.forEach((a, i) => { a.className = i === n ? 'ici' : i < n ? 'vu' : ''; if(i === n) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); });
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if(s.entrer) s.entrer();
  Nuage.changer(s, 1);
  if(location.hash !== '#'+(n+1)) history.replaceState(null, '', '#'+(n+1));
  noterOrateur();
}
const suivant = () => etape < (SC[num].etapes || 0) ? poserEtape(etape+1) : aller(num+1);
const precedent = () => etape > 0 ? poserEtape(etape-1) : num > 0 && aller(num-1, 9);
addEventListener('keydown', e => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const act = document.activeElement, curseur = act && act.type === 'range', bouton = act && (act.tagName === 'BUTTON' || act.tagName === 'A');
  if(e.key === 'PageDown' || (e.key === 'ArrowRight' && !curseur) || (e.key === ' ' && !bouton)){ e.preventDefault(); suivant(); }
  else if(e.key === 'PageUp' || (e.key === 'ArrowLeft' && !curseur)){ e.preventDefault(); precedent(); }
  else if(e.key === 'Home' && !curseur) aller(0); else if(e.key === 'End' && !curseur) aller(SC.length-1);
  else if(e.key === 'f' || e.key === 'F') plein.click(); else if(e.key === 'n' || e.key === 'N') ouvrirNotes();
});
/* un curseur réglé à la souris rend tout de suite les flèches à la navigation */
addEventListener('pointerup', () => setTimeout(() => { const a = document.activeElement; if(a && (a.type === 'range' || a.tagName === 'BUTTON')) a.blur(); }, 0));
addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1),10)-1; if(n >= 0 && n !== num) aller(n); });
let doigt = null;
addEventListener('touchstart', e => { doigt = e.target.closest('input,button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, {passive:true});
addEventListener('touchend', e => { if(!doigt) return; const d = e.changedTouches[0].clientX-doigt[0], v = e.changedTouches[0].clientY-doigt[1]; doigt = null; if(Math.abs(d) > 60 && Math.abs(d) > 2*Math.abs(v)) (d < 0 ? suivant : precedent)(); }, {passive:true});

/* fenêtre de l'orateur : touche N */
let fo = null;
function ouvrirNotes(){
  fo = window.open('', 'notes-orateur', 'width=620,height=460'); if(!fo) return;
  fo.document.body.innerHTML = '<div style="font:22px/1.45 Segoe UI,sans-serif;padding:22px;color:#101f5c"><div id="h" style="font-weight:700"></div><h1 id="t" style="font-size:30px;margin:12px 0"></h1><p id="n"></p><p id="s" style="margin-top:26px;color:#4c5c8f"></p></div>';
  fo.document.title = 'Notes'; fo.onkeydown = e => { if(['ArrowRight','PageDown',' '].includes(e.key)) suivant(); if(['ArrowLeft','PageUp'].includes(e.key)) precedent(); };
  noterOrateur();
}
function noterOrateur(){
  if(!fo || fo.closed) return; const d = fo.document, q = SC[num+1];
  d.getElementById('t').textContent = (num+1)+'. '+$(SC[num].id).getAttribute('aria-label'); d.getElementById('n').textContent = SC[num].note;
  d.getElementById('s').textContent = q ? 'Ensuite : '+$(q.id).getAttribute('aria-label') : '';
}
setInterval(() => { if(fo && !fo.closed){ const s = Math.floor((performance.now()-journal.debut)/1000); fo.document.getElementById('h').textContent = Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s'; } }, 1000);

window.Expose = {aller, poserEtape, SC, etat:() => ({num, etape, taux, w1, w2, seuil, phrase:colle(phrase)})};

/* départ : on attend la police, mais pas plus d'une seconde et demie */
remettre();
let parti = false;
function partir(){ composer(); if(parti){ if(SC[num].id === 's0' || SC[num].id === 's17') refaire(0); return; } parti = true; const n = parseInt(location.hash.slice(1),10)-1; aller(n > 0 ? n : 0); }
const police = document.fonts && document.fonts.load ? document.fonts.load('800 100px "Bricolage Grotesque"', 'À') : Promise.resolve();
police.then(partir, partir); setTimeout(() => { if(!parti) partir(); }, 1500);
})();
