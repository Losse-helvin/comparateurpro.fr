/* =====================================================================
   progression.js — indicateur de progression (LP Gestion de patrimoine)
   ---------------------------------------------------------------------
   Module léger, vanilla JS. Il ne gère ni la navigation ni la validation
   des étapes : le runtime Webflow (script.js) fait cela via
   jQuery show()/hide() sur les [data-form="step"].

   Ce module se contente d'observer l'étape actuellement visible et de
   rafraîchir l'indicateur :
   - barre de progression (#pat-progress-fill) ;
   - texte « Étape X sur N » (#pat-progress-text) ;
   - passage à 100 % quand le message de confirmation s'affiche.

   Calcul de l'étape : parcours des [data-form="step"] du formulaire,
   l'étape visible est celle dont getClientRects() est non vide
   (identique au mécanisme utilisé par retour-formulaire.js).

   Précaution anti-boucle : le rafraîchissement n'écrit dans l'indicateur
   que si la valeur change, ce qui évite que la mutation générée par
   l'écriture ne relance le callback de l'observateur.
   ===================================================================== */
(function () {
  'use strict';

  function init() {
    var form = document.querySelector('form[data-form="multistep"]');
    var fill = document.getElementById('pat-progress-fill');
    var text = document.getElementById('pat-progress-text');
    if (!form || !fill || !text) return;

    var steps = Array.prototype.slice.call(form.querySelectorAll('[data-form="step"]'));
    if (!steps.length) return;

    var total = steps.length;
    var dernierPourcent = null;
    var dernierTexte = null;

    function etapeVisible() {
      for (var i = 0; i < steps.length; i++) {
        try {
          if (steps[i].getClientRects().length) return i;
        } catch (e) { /* ignore */ }
      }
      return -1;
    }

    function estConfirme() {
      var parent = form.parentElement;
      if (!parent) return false;
      var done = parent.querySelector('.w-form-done');
      if (!done) return false;
      if (done.style.display === 'none' || done.style.display === '') return false;
      try { return !!done.getClientRects().length; } catch (e) { return false; }
    }

    function appliquer(pourcent, label) {
      if (pourcent === dernierPourcent && label === dernierTexte) return;
      dernierPourcent = pourcent;
      dernierTexte = label;
      try {
        fill.style.width = pourcent + '%';
        text.textContent = label;
      } catch (e) { /* ne pas bloquer le formulaire en cas d'anomalie */ }
    }

    function rafraichir() {
      try {
        if (estConfirme()) {
          appliquer(100, 'Demande envoyée');
          return;
        }
        var idx = etapeVisible();
        if (idx < 0) return;
        var pourcent = Math.round(((idx + 1) / total) * 100);
        appliquer(pourcent, 'Étape ' + (idx + 1) + ' sur ' + total);
      } catch (e) { /* ignore */ }
    }

    function observer() {
      try {
        var observer = new MutationObserver(function () { rafraichir(); });
        /* Surveiller le formulaire ET son contenant : le message de
           confirmation (.w-form-done) est un frère du formulaire. */
        var cibles = [form];
        if (form.parentElement) cibles.push(form.parentElement);
        cibles.forEach(function (cible) {
          observer.observe(cible, {
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class'],
            childList: true
          });
        });
      } catch (e) {
        /* Repli : rafraîchir à chaque interaction */
        form.addEventListener('click', rafraichir, true);
      }
    }

    rafraichir();
    observer();
    window.addEventListener('resize', rafraichir);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
    window.addEventListener('load', init);
  } else {
    init();
  }
})();
