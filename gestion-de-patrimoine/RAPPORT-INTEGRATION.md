# Rapport d'intégration — `gestion-de-patrimoine` (ComparateurPro)

- **Page** : `gestion-de-patrimoine/index.html` (dépôt GitHub, export Webflow + modules ComparateurPro)
- **Domaine cible** : https://gestion-de-patrimoine.lp.comparateurpro.fr/
- **Date** : 2026-12-03

## Résumé

Landing page de génération de leads dédiée à la **gestion de patrimoine**,
développée dans l'identité ComparateurPro (rouge / bleu / noir / doré,
polices Oswald + Source Sans 3 rapatriées). Le formulaire multi-étapes
reprend l'architecture Webflow des LP de référence du dépôt
(`complementaire-retraite-tns-v2`), avec les mécanismes fonctionnels
existants : soumission CRM HelloLead + Google Sheets, vérification SMS,
validation, honeypot, tracking et conservation des réponses.

## Fichiers livrés

| Fichier | Rôle |
|---|---|
| `index.html` | Structure HTML5, SEO, GTM, formulaire multi-étapes |
| `style.css` | Styles propres LP (mobile-first, responsive) |
| `script.js` | Runtime Webflow multi-étapes (runtime partagé, inchangé) |
| `lead-handler.js` | Soumission lead CRM HelloLead + Google Sheets, tracking, honeypot |
| `verification-sms.js` | Vérification du numéro de téléphone par SMS |
| `mobile-ux.js` | Confort mobile, zones tactiles, étiquettes, erreurs visibles |
| `retour-formulaire.js` | Conservation des réponses après « Précédent » |
| `progression.js` | Indicateur de progression « Étape X sur 9 » |
| `fonts-global.css` + `fonts/` | Polices rapatriées (pas de dépendance Google Fonts) |
| `img/` | Logo ComparateurPro, favicon, images hero / accompagnement |
| `robots.txt`, `sitemap.xml` | SEO |

## Formulaire (questions intégrées scrupuleusement)

1. Quelle est votre situation professionnelle actuelle ? — Salarié / Chef d'entreprise, salarié ou non salarié / Profession libérale / Retraité / Autre statut
2. Souhaitez-vous faire le point avec un expert en gestion de patrimoine… ? — Oui / Non
3. Disposez-vous actuellement de plus de 5 000 € à investir ? — Oui / Non
4. Avez-vous la possibilité d'épargner régulièrement ? — Oui / Non
   - **4a** (affichée **uniquement** si 4 = Oui) : Quel montant pouvez-vous épargner chaque mois ? — 7 paliers (Moins de 100 € … Plus de 2 000 €)
   - Si 4 = Non : passage direct à la question 5.
5. Quel est votre objectif principal ? — 6 réponses (impôts / retraite / immobilier / somme disponible / transmission / conseil global)

Parcours : 9 étapes (5 questions + Q4a + mail + nom/prénom + téléphone/consentement).
Navigation Suivant / Précédent, validation avant passage, indicateur de progression.

## Intégrations fonctionnelles réutilisées

- **CRM HelloLead** : `POST { payload: { formId, id, data } }`, transport
  `nocors` (sendBeacon puis fetch text/plain). **formId à renseigner** (voir
  point bloquant) ; la transmission est activée.
- **Google Sheets** (Apps Script partagé) : envoi `form-urlencoded`,
  confirmation requise pour valider la soumission. Champs plats
  (nom, prénom, mail, téléphone, telephone_verifie, solution = reponse_1,
  enjeu = recap questions/réponses, source, categorie, tracking…).
- **Vérification SMS** (`verification-sms.js`) : envoi et vérification du
  code, envoi du lead bloqué tant que le numéro n'est pas vérifié.
- **Tracking** : utm_/ltm_, gclid/fbclid/msclkid, sessionStorage,
  événements GTM (`formulaire_lead`, `user_data`), page_url / referrer.
- **Honeypot anti-spam**, consentement obligatoire, messages d'erreur.
- **GTM** : `GTM-WMVZJKS` (ComparateurPro) + Consent Mode V2.
- **redirection** : après confirmation, redirection vers la page définie
  par `ltm_typ` / `data-redirect` (mécanisme existant, non activé par défaut).

## Tests réalisés

Suite `tests/gestion-patrimoine.test.cjs` (node:test + jsdom + jQuery),
**10/10 OK** :

- Structure : 6 questions, libellés exacts, réponses complètes ;
- Conditionnalité Q4 → Q4a (`data-go-to`) ;
- Soumission bloquée sans SMS, envoi CRM + confirmation Sheets obligatoire ;
- Payload CRM complet (réponses, tracking, formId, recap, téléphone vérifié) ;
- Validation (email, téléphone, consentement) ;
- Honeypot ;
- Tracking (événements GTM, source, gclid) ;
- Conservation des réponses après « Précédent » ;
- Indicateur de progression ;
- Présence de tous les fichiers de ressources.

Tests de régression du dépôt exécutés : `nouvelles-lp-simples` et
`mobile-ux-regression` (8/8 OK). Le test `lead-reference` garde ses
résultats antérieurs (4 échecs préexistants sur la LP
`assurance-consultants-societe-conseil`, indépendants de cette création).

## Points restant à configurer / valider (point bloquant)

1. **formId CRM HelloLead** : `lead-handler.js` contient
   `formId: ''` — à remplacer par l'identifiant du formulaire « Gestion de
   patrimoine » **après création du formulaire côté CRM HelloLead**.
   Avant cela, le lead est transmis à l'API mais n'est pas lié à un
   formulaire CRM précis.
2. **Mise en ligne** : déployer le dossier sur le serveur ComparateurPro
   (domaine `gestion-de-patrimoine.lp.comparateurpro.fr`), vérifier les
   images et le rendu desktop/mobile, puis le parcours complet en
   production (test SMS avec un numéro de test, réception du lead en
   CRM / Sheets, Tag Assistant).
3. **Vérifier le canonical** et les liens footer si la LP est déployée
   sous un autre hostname.
4. **QA humain** : comparaison visuelle, Lighthouse mobile, parcours
   complet utilisateur.

_Aucun partenaire, certification, garantie, chiffre ou témoignage inventé._

## --- Optimisation marketing, UX/UI et conversion (mission) ---

Date : 2026-12-03
Branche : arena/3fd27027-comparateurpro-fr

### A. Proposition de valeur — HERO
- Titre impactant : « Votre bilan patrimonial gratuit, avec un conseiller spécialisé. »
- Sous-titre bénéfices : impôts, retraite, immobilier, transmission + préparation 2027.
- Bullets raccourcis et orientés bénéfices (bilan gratuit, conseiller dédié, sans engagement).
- Ajout d'un CTA « Commencer mon bilan gratuit → » (pat-cta-hero) pointant vers le formulaire.

### B. Réassurance et crédibilité
- Section reassurance enrichie : 4 cartes répondant aux questions du prospect
  (gratuit/sans engagement, qui contacte, déroulement étape par étape, données protégées).
- Ajout d'une note de crédibilité signalant que les partenaires/labels/certifications
  nécessitent validation : aucun logo, chiffre ou témoignage inventé.

### C. Contenu patrimonial (nouvelle section)
- Section « Solutions patrimoniales » : 7 dispositifs synthétiques
  - Immobilier & fiscalité : Relance Logement (sous réserve de confirmation réglementaire),
    Denormandie, LMNP, Déficit foncier.
  - Épargne & retraite : PER, Assurance-vie, PEA.
- Chaque carte : fonctionnement bref + intérêt potentiel + conditions/limites.
- Note : contenu informatif, pas de conseil personnalisé ni de promesse de résultat.

### D. FAQ (nouvelle section)
- 9 questions objection-levantes sous forme d'accordéon accessible (details/summary).

### E. UX/UI
- Styles CTA hero, sous-titres, notes crédibilité, cartes patrimoine, FAQ.
- Responsive adapté : grilles 2 colonnes (tablette) + desktop.

### Fonctionnalités préservées
- Formulaire complet (9 étapes, Q1-Q5, Q4a conditionnel), CRM, notifications,
  validations, navigation, indicateur de progression, tracking URL, scripts intacts.
- V1 n'avait pas de GTM/GA4 : état conservé (rien ajouté, rien inventé).

### Tests
- tests/gestion-patrimoine.test.cjs : 10/10 pass.
- Serveur HTTP local : index + style.css → 200.
- HTML valide : 5 sections équilibrées, 9 details FAQ équilibrés.
