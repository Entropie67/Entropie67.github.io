(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const views = Array.from(document.querySelectorAll('.diapo'));
  const player = $('ecran'), lab = $('labo'), frame = lab.querySelector('iframe');
  const fallback = $('secours'), root = document.documentElement;
  let index = 0, presenter, timer;
  function showNotes() {
    const target = presenter && !presenter.closed ? presenter.document.querySelector('article') : fallback.querySelector('article');
    const template = views[index].querySelector('template');
    target.replaceChildren(template.content.cloneNode(true));
    if (target.ownerDocument !== document) {
      presenter.document.title = 'Notes '+(index+1)+' / '+views.length;
      presenter.scrollTo(0,0);
    }
  }
  function notes() {
    if (!presenter || presenter.closed) {
      presenter = window.open('', '_blank', 'popup,width=630,height=670');
      if (!presenter) { showNotes(); fallback.showModal(); return; }
      const d = presenter.document;
      d.documentElement.lang = 'fr';
      const style = d.createElement('style');
      style.textContent = 'body{background:#fcf9f4;color:#071834;margin:26px;font:19px/1.44 system-ui}h2{line-height:1.15}a{color:#a42e1b}.source{font-size:15px;color:#425169}';
      d.head.append(style);
      d.body.append(d.createElement('article'));
      presenter.addEventListener('keydown', e => {
        if (['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)) navigate(e);
      });
    }
    showNotes();
    presenter.focus();
  }
  function go(n) {
    views[index].hidden = true;
    index = Number.isInteger(n) ? Math.min(views.length-1, Math.max(0,n)) : 0;
    views[index].hidden = false;
    player.scrollTop = 0;
    $('liste').value = String(index+1);
    $('rang').textContent = String(index+1).padStart(2,'0')+' / '+views.length;
    $('avant').disabled = index === 0;
    $('apres').disabled = index === views.length-1;
    $('atelier').hidden = ![12,13].includes(index);
    if (location.hash !== '#'+(index+1)) history.replaceState(null,'','#'+(index+1));
    if (presenter && !presenter.closed) showNotes();
  }
  function workshop() {
    if (!frame.hasAttribute('src')) frame.src = $('atelier').href;
    lab.showModal();
    frame.focus();
  }
  $('retour').onclick = () => lab.close();
  $('atelier').onclick = e => {
    if(e.ctrlKey||e.shiftKey||e.metaKey||!lab.showModal) return;
    e.preventDefault(); workshop();
  };
  frame.onload = () => {
    if (!lab.open) return;
    frame.contentWindow.focus();
    frame.contentWindow.addEventListener('keydown', e => {
      if(e.key==='Escape' && !frame.contentDocument.querySelector('dialog[open]')) lab.close();
    });
  };
  $('liste').onchange = e => { go(Number(e.target.value)-1); e.target.blur(); };
  $('avant').onclick = () => go(index-1);
  $('apres').onclick = () => go(index+1);
  $('notes').onclick = notes;
  $('zoom').hidden = !document.fullscreenEnabled;
  $('zoom').onclick = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await root.requestFullscreen(); }
    catch { $('zoom').hidden = true; }
  };
  function reveal() {
    root.classList.remove('quiet');
    clearTimeout(timer);
    if (document.fullscreenElement) timer=setTimeout(()=>root.classList.add('quiet'),2200);
  }
  document.addEventListener('fullscreenchange', () => {
    $('zoom').setAttribute('aria-label',document.fullscreenElement?'Quitter le plein écran':'Plein écran');
    reveal();
  });
  document.addEventListener('pointermove',reveal);
  document.addEventListener('pointerdown',reveal);
  document.querySelector('nav').addEventListener('click', e => {
    if(e.detail && e.target.matches('button,a')) e.target.blur();
  });
  function navigate(e) {
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT'||lab.open||fallback.open)return;
    switch(e.key.toLowerCase()){
      case ' ': if (e.target.closest?.('button,a')) return;
      case 'arrowright':case 'pagedown':go(index+1);break;
      case 'arrowleft':case 'pageup':go(index-1);break;
      case 'home':go(0);break;
      case 'end':go(views.length-1);break;
      case 'f':if(!$('zoom').hidden)$('zoom').click();break;
      case 'n':notes();break;
      case 'b':if(lab.showModal)workshop();else location.href=$('atelier').href;break;
      default:return;
    }
    e.preventDefault();
  }
  document.addEventListener('keydown',navigate);
  let start;
  player.addEventListener('touchstart', e => {start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  player.addEventListener('touchend', e => {
    if (!start) return;
    const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5)go(index+(dx<0?1:-1));
    start=null;
  },{passive:true});
  const followHash = () => go(Number(location.hash.slice(1))-1);
  window.addEventListener('hashchange',followHash);
  followHash();
})();
