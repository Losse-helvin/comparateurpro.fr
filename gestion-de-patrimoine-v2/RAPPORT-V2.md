# Rapport — V2 « gestion-de-patrimoine » (ComparateurPro)

Date : 2026-12-03
Branche : `arena/3fd27027-comparateurpro-fr`

## Contexte

La V2 est une **landing page complète** avec **son propre formulaire**
(formName `gestion-de-patrimoine-v2-formly`, distinct de la V1). Son
**design UI/UX est inspiré de `assurance-tns-pro-v2-adw`** comme exemple de
base : logo en haut, encadré de contact (« Vous êtes conseiller ?
Contactez-nous »), formulaire encadré, structure claire.

## Modifications apportées (cette demande)

1. **Chacun a son propre formulaire** — la V2 est une LP complète (plus
   un wrapper + iframe). Elle possède son propre formulaire multi-étapes
   (9 étapes, mêmes questions/réponses que la V1) avec `data-name` / `id`
   distincts : `wf-form-gestion-patrimoine-v2-formly` et
   `formName: 'gestion-de-patrimoine-v2-formly'`.
2. **Corrigé le bouton de formulaire** — le bouton de soumission est un
   `<input type="submit">`. CSS corrigé : `display: inline-flex` ne
   s'applique pas aux inputs ; ajout d'une règle forçant
   `display: block; width: 100%; appearance: none` pour `input[type="submit"]`.
3. **Logo à droite et en haut** — `.pat-header` passe de
   `justify-content: center` à `justify-content: flex-end` (logo à droite,
   en haut de page). Appliqué sur la V1 et la V2.
4. **Design UI/UX de `assurance-tns-pro-v2-adw`** — la V2 reprend la
   structure de ce modèle : logo en haut, encadré de contact conseiller
   (`v2-contact-avocat`), formulaire encadré, typographie Poppins. Pas de
   GTM (point 4 conservé).

## Fichiers V2

```
gestion-de-patrimoine-v2/
├── index.html          ← LP complète : logo droite/haut, encadre contact, formulaire propre
├── style.css           ← design inspiré assurance-tns-pro-v2-adw + bouton corrigé
├── lead-handler.js     ← livraison CRM/Sheets (formName propre V2)
├── verification-sms.js ← vérification SMS
├── progression.js      ← barre de progression
├── retour-formulaire.js← conservation des réponses
├── script.js           ← bundle Webflow (bannière cookie)
├── mobile-ux.js        ← UX mobile
├── fonts-global.css, fonts/
├── img/
├── robots.txt, sitemap.xml
└── RAPPORT-V2.md
```

## Points d'optimisation conservés

- **Point 1** images optimisées (hero/accompagnement + srcset) — V1 et V2.
- **Point 2** pied de page © 2026 — V1 et V2.
- **Point 3** contextes + design (Android + PC) — V1 et V2.
- **Point 4** GTM + IDs de clic retirés — V1 et V2 (aucun GTM dans les deux).
- **Point 5** formulaire en haut sur mobile — V1 et V2.
- **Point 6** V2 créée, avec le **point 3** appliqué (design
  `assurance-tns-pro-v2-adw`).

## Tests

- `tests/gestion-patrimoine.test.cjs` : **10/10 pass** (V1).
- `tests/gestion-patrimoine-v2.test.cjs` : **7/7 pass** (V2 : LP complète,
  formulaire propre, pas de GTM, design tns-pro-v2-adw, logo droite/haut,
  bouton, soumission CRM/Sheets, footer 2026).
- Serveur HTTP local : ressources V1 + V2 → **200**.

## Blocker (inchangé)

`formId` vide dans `lead-handler.js` (V1 et V2) : créer les formes
« Gestion de patrimoine » et « Gestion de patrimoine V2 » dans le CRM
HelloLead avant soumission réelle. Aucun `formId` inventé.
