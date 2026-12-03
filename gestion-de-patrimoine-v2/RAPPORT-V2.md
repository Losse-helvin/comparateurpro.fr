# Rapport — V2 « gestion-de-patrimoine » (ComparateurPro)

Date : 2026-12-03
Branche : `arena/3fd27027-comparateurpro-fr`

## Modifications (cette demande)

### V1 (`gestion-de-patrimoine/`)
1. **Logo ComparateurPro à gauche en haut** — `.pat-header` passe de
   `justify-content: flex-end` à `justify-content: flex-start` (logo à
   gauche, en haut de page).
2. **Corrigé la responsive du bouton « Suivant »** — le bouton utilisait
   `flex: 1` sans `min-width: 0`, ce qui pouvait causer un overflow sur
   mobile si le texte est long. Ajout de `flex: 1 1 auto; min-width: 0;`
   et `flex-wrap: wrap` sur `.pat-boutons`. Le bouton reste lisible et
   pleine largeur sur mobile.

### V2 (`gestion-de-patrimoine-v2/`)
**Copié le LP « assurance-professionnelle-tns-v2 » comme template de
référence.** La V2 reprend la structure et le design de ce template :
- `style.css` — CSS complet du template (173 KB).
- `lead-handler.js`, `verification-sms.js`, `mobile-ux.js`, `script.js`,
  `fonts-global.css`, `fonts/` — copiés du template.
- Images du template copiées (`1_1.png`, `2_1.png`, `3_1.png`, `4.avif`,
  `hero-background.jpg`, logo, favicon).
- `index.html` — **structure du template** : logo en haut à gauche
  (`.logo-assurance-professionnelle`), background (`.background-assurance-
  professionel`), formulaire (`.formulaire-iard rc-pro-adw`), carrousel,
  sections de contenu (`content-1/2/4-assurance`), footer.

**Adaptations apportées au template :**
- **Formulaire gestion-de-patrimoine** — le formulaire multi-étapes
  (9 étapes, questions/réponses patrimoine, conditionnalité Q4→Q4a) est
  adapté aux classes CSS du template (`titre-assurance-iard`,
  `radio-btn iard-mobile`, `etape-bouton assurance-iard`,
  `bouton-precedent/suivant rc-pro`, `button-83 rc-pro`,
  `bouton-valider rc-pro`).
- **FormName propre** — `gestion-de-patrimoine-v2-formly` (chaque LP a
  son formulaire), `id` : `wf-form-gestion-patrimoine-v2-formly`.
- **GTM retiré** (point 4) — loader GTM-WMVZJKS, Consent Mode et
  `<noscript>` retirés du HTML.
- **Pied de page © 2026** — le template était en © 2025, mis à 2026.
- **Contenu adapté** — titre hero, sections et textes orientés gestion de
  patrimoine (optimisation, retraite, investissement, transmission).
- **Bouton submit corrigé** — `.bouton-valider` du template a
  `width: 100px` (trop petit pour un submit). Ajout d'une règle
  `input[type="submit"].bouton-valider` avec `width: 100%`,
  `min-height`, `appearance: none`.

## Tests
- `tests/gestion-patrimoine.test.cjs` : **10/10 pass** (V1).
- `tests/gestion-patrimoine-v2.test.cjs` : **7/7 pass** (V2 : LP complète,
  formulaire propre, pas de GTM, design template, logo gauche/haut,
  bouton, soumission CRM/Sheets, footer 2026).
- Serveur HTTP local : ressources V1 + V2 → **200**.

## Blocker (inchangé)
`formId` vide dans `lead-handler.js` (V1 et V2) : créer les formes
« Gestion de patrimoine » et « Gestion de patrimoine V2 » dans le CRM
HelloLead avant soumission réelle. Aucun `formId` inventé.
