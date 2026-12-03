# Rapport — V2 « gestion-de-patrimoine » (ComparateurPro)

Date : 2026-12-03
Branche : `arena/3fd27027-comparateurpro-fr`

## Contexte

Création d'une **deuxième version (V2)** de la landing page « gestion de
patrimoine » ComparateurPro, **modèlée sur `assurance-consultants-societe-conseil`**
(architecture **wrapper + iframe + `bridge.js`**). Cette V2 est un wrapper
qui **embarque la LP optimisée `gestion-de-patrimoine`** via un iframe et
pilotée par un pont parent↔iframe.

Le point **3 (amélioration contextes + design, Android + PC)** est appliqué
à la V2 comme demandé.

## Architecture

```
gestion-de-patrimoine-v2/         ← wrapper (cette V2)
├── index.html                    ← page wrapper : hero contexte + iframe + footer
├── bridge.js                     ← pont parent↔iframe (protocole ubepro-assurance-v1)
├── style.css                     ← design mobile-first (Android) + hiérarchie PC
├── mobile-ux.js                  ← UX mobile partagée
├── fonts-global.css, fonts/      ← typographie locale
├── img/                          ← logo, favicon, webclip
├── robots.txt, sitemap.xml       ← SEO
└── RAPPORT-V2.md
```

- **`index.html`** : wrapper sans GTM (point 4). Il contient un hero de
  contexte (mention explicite **téléphone / ordinateur**) et un iframe
  `#lp-patrimoine-frame` pointant vers **`../gestion-de-patrimoine/`**
  (la LP optimisée V1, déjà sur `main`).
- **`bridge.js`** : adapté du modèle `assurance-consultants-societe-conseil`.
  Même protocole **`ubepro-assurance-v1`** que la LP enfant parle déjà
  (`gestion-de-patrimoine/lead-handler.js`). Il relaie :
  - le **consentement** (consent-state) ;
  - l'**URL d'attribution** (landing-url, avec filtrage par consentement) ;
  - le **relais SMS** (`envoyer_code` / `verifier_code`) via
    `https://mc.hellolead.pro/mon_compte/api/smspartner/envoi_code_verification.php`
    (mécanisme existant, non inventé).
- **`style.css`** : design mobile-first (Android) avec médias
  `max-width: 959px`, et hiérarchie renforcée desktop (PC) avec
  `min-width: 960px` — **point 3 appliqué**.

## Cohérence avec la LP enfant

- La LP `gestion-de-patrimoine` a été complétée pour **autoriser l'origine V2**
  dans `ALLOWED_PARENT_ORIGINS` :
  `https://gestion-de-patrimoine-v2.lp.comparateurpro.fr`.
  Aucune autre LP existante n'a été modifiée.
- La LP enfant parle déjà le protocole bridge (`bridge-ready` → `bridge-init`
  nonce, `consent-state`, `landing-url`, `sms-request`), donc le wrapper
  fonctionne sans duplication de code de lead.

## Points d'optimisation appliqués (récapitulatif global)

1. **Images générées + optimisées** — dans `gestion-de-patrimoine/img/`
   (`hero-patrimoine.jpg` 1600×1067, `hero-patrimoine-800.jpg`,
   `accompagnement-patrimoine.jpg` 1200×800, `accompagnement-patrimoine-640.jpg`),
   avec `srcset`/`sizes`/`decoding="async"`.
2. **Pied de page © 2026** — déjà à jour (V1 et V2).
3. **Contextes + design améliorés (Android + PC)** — hero enrichi (téléphone /
   ordinateur, points forts adaptés), CSS mobile renforcé (touch targets,
   typographie) et hiérarchie desktop. Appliqué à la **V1** et à la **V2**.
4. **GTM + clic retirés** — suppression du loader GTM-WMVZJKS, de la Consent
   Mode, du `<noscript>` GTM, des champs cachés `gclid/msclkid/fbclid/
   gbraid/wbraid/ttclid`, de la fonction `pushLeadEvents`/`dataLayer`, et des
   IDs de clic du tracking. Le tracking **utm/ltm** (source CRM/Sheets) est
   conservé. Le V2 est créé sans GTM.
5. **Formulaire visible en premier et en haut sur mobile** — ordre inversé via
   `order` dans un média mobile (`max-width: 959px`).
6. **V2 créée** (wrapper + iframe + `bridge.js`) avec le **point 3** appliqué.

## Tests

- `tests/gestion-patrimoine.test.cjs` : **10/10 pass** (LP V1 : structure,
  soumission CRM/Sheets, validation, SMS, honeypot, progression, tracking
  sans GTM, conservation des réponses).
- `tests/gestion-patrimoine-v2.test.cjs` : **6/6 pass** (V2 : wrapper +
  iframe + bridge, absence de GTM, relais consentement, relais SMS,
  design/contexte, footer 2026).
- Serveur HTTP local : tous les ressources V2 et LP enfant renvoient **200**,
  le `src` de l'iframe resolve vers la LP enfant.

## Blocker (inchangé)

`formId` vide dans `gestion-de-patrimoine/lead-handler.js` : créer une forme
« Gestion de patrimoine » dans le CRM HelloLead avant la soumission réelle.
Aucun `formId` inventé.
