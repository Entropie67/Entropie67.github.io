/* =====================================================================
   deck.js — met chaque diaporama à l'échelle de l'écran.

   Les diaporamas sont dessinés et vérifiés sur un écran de référence de
   1280 × 720. Sans ce script, les tailles plafonnent à cette référence :
   sur un vidéoprojecteur plus grand, le texte reste petit et le vide
   s'installe. Ici, on agrandit (ou on réduit) la page entière pour que
   l'écran de référence remplisse la fenêtre : mêmes proportions, mêmes
   retours à la ligne, mais lisible du fond de la salle.

   - Chargé dans le <head>, après le <style> de la page.
   - Sans effet sur téléphone (fenêtre étroite) ni dans la séance miroir
     (page affichée dans un cadre) : la mise en page d'origine y reste.
   - Pour le couper ponctuellement : ajouter ?fit=0 à l'adresse.
   ===================================================================== */
(function(){
  'use strict';
  var BASE_W = 1280, BASE_H = 720;
  var root = document.documentElement;

  var framed = false;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  var off = /[?&]fit=0\b/.test(location.search);

  /* 1. Les unités de fenêtre (vh, vw) des styles de la page passent par deux
        variables : une fois la page agrandie, « 3vh » doit valoir 3 % de
        l'écran de référence, pas 3 % de la fenêtre réelle. */
  var UNIT = /(-?\d*\.?\d+)(vh|vw)\b/g;
  function patchStyles(){
    var list = document.querySelectorAll('style:not([data-fit])');
    for (var i = 0; i < list.length; i++){
      var st = list[i], t = st.textContent;
      st.setAttribute('data-fit', '1');
      if (/\d(?:vh|vw)\b/.test(t)) st.textContent = t.replace(UNIT, 'calc($1*var(--fit-$2,1$2))');
    }
  }

  /* 2. L'échelle : le plus grand agrandissement qui garde 1280 × 720 visible. */
  function fit(){
    var w = window.innerWidth, h = window.innerHeight;
    var on = !framed && !off && w >= 900 && h >= 480;
    if (!on){
      root.style.zoom = '';
      root.style.removeProperty('--fit-vh');
      root.style.removeProperty('--fit-vw');
      root.removeAttribute('data-fit');
      return;
    }
    var z = Math.min(w / BASE_W, h / BASE_H);
    root.style.zoom = z;
    root.style.setProperty('--fit-vh', (h / z / 100) + 'px');
    root.style.setProperty('--fit-vw', (w / z / 100) + 'px');
    root.setAttribute('data-fit', '1');
  }

  patchStyles();
  fit();
  window.addEventListener('resize', fit);
  document.addEventListener('DOMContentLoaded', function(){ patchStyles(); fit(); });
})();
