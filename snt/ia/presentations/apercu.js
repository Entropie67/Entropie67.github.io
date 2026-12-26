// Aperçu de la scène « Une donnée, quarante mille » d’Opus (presentation/scenes.js).
// On ne charge ni le diaporama complet ni ses commandes sur la page de choix.
(() => {
  const panel = document.querySelector('.opus'), canvas = panel.querySelector('canvas');
  const g = canvas.getContext('2d');
  if (!g) return;
  let seed = 20261211;
  function random() {
    seed = (seed + 0x6D2B79F5) | 0;
    let v = Math.imul(seed ^ seed >>> 15, 1 | seed);
    v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v;
    return ((v ^ v >>> 14) >>> 0) / 4294967296;
  }
  const gaussian = () => Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
  const stars = Array.from({length:40000}, (_,i) => {
    const u=random(), r=24+560*u**.95, a=random()*2*Math.PI+2.86*Math.log(r/24)+(i%3)*2.094;
    const spread=8+r*.05;
    return [r*Math.cos(a)+gaussian()*spread,r*Math.sin(a)+gaussian()*spread,
            (random()-.5)*r*(.35*(1-u)+.12),random()>.97?2.45:1.25,u];
  });
  function render(angle) {
    g.clearRect(0,0,1120,492);
    const c=Math.cos(angle),s=Math.sin(angle);
    g.fillStyle='#bad8ff';
    for (const [x,z,h,size,u] of stars) {
      const depth=x*s+z*c, p=900/(900+depth*.8), d=p*size;
      g.globalAlpha=Math.min(.99,(.75-.32*u)*p);
      g.fillRect(560+(x*c-z*s)*p*.94,212+(depth*.34+h)*p*.9,d,d);
    }
  }
  render(.34);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let id=0, angle=.34, last=0;
  function tick(now) {
    if (now-last>45) {angle+=.008; render(angle); last=now;}
    id=requestAnimationFrame(tick);
  }
  panel.addEventListener('mouseenter',()=>{if(!reduced.matches && !id)id=requestAnimationFrame(tick)});
  panel.addEventListener('mouseleave',()=>{cancelAnimationFrame(id);id=0});
})();
