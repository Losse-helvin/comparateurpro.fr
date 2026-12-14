const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const pageDir = path.join(root, 'gestion-de-patrimoine');
const html = fs.readFileSync(path.join(pageDir, 'index.html'), 'utf8');
const marketingScript = fs.readFileSync(path.join(pageDir, 'marketing-copy.js'), 'utf8');

test('copy marketing bascule à minuit Europe/Paris, sans dépendre du fuseau navigateur', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/' });
  dom.window.eval(marketingScript);
  const marketing = dom.window.PatrimoineMarketing;

  const beforeBoundary = marketing.contentForDate(new Date('2026-12-31T22:59:59.999Z'));
  const atBoundary = marketing.contentForDate(new Date('2026-12-31T23:00:00.000Z'));

  assert.match(beforeBoundary.title, /avant le 31 décembre/);
  assert.match(beforeBoundary.subtitle, /réduire votre impôt sur les revenus de 2026/);
  assert.match(atBoundary.title, /en 2027/);
  assert.match(atBoundary.subtitle, /optimiser votre fiscalité en 2027/);
  dom.window.close();
});

test('copie visible initiale correspond à la date Paris du 31/12/2026', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/' });
  const title = dom.window.document.getElementById('pat-marketing-title');
  const subtitle = dom.window.document.getElementById('pat-marketing-subtitle');
  const originalDate = dom.window.Date;
  dom.window.Date = class extends originalDate {
    constructor(...args) { super(...(args.length ? args : ['2026-12-31T22:00:00.000Z'])); }
    static now() { return new originalDate('2026-12-31T22:00:00.000Z').getTime(); }
  };
  dom.window.eval(marketingScript);

  assert.match(title.textContent, /Faites le point sur votre patrimoine avant le 31 décembre/);
  assert.match(subtitle.textContent, /réduire votre impôt sur les revenus de 2026/);
  assert.equal(dom.window.document.title, 'Faites le point sur votre patrimoine avant le 31 décembre — ComparateurPro');
  dom.window.close();
});

test('rendu dynamique affiche la version 2 le 01/01/2027 à minuit Paris', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/' });
  const originalDate = dom.window.Date;
  dom.window.Date = class extends originalDate {
    constructor(...args) { super(...(args.length ? args : ['2026-12-31T23:00:00.000Z'])); }
    static now() { return new originalDate('2026-12-31T23:00:00.000Z').getTime(); }
  };
  dom.window.eval(marketingScript);
  assert.match(dom.window.document.getElementById('pat-marketing-title').textContent, /Prenez de l’avance sur vos projets patrimoniaux en 2027/);
  assert.match(dom.window.document.getElementById('pat-marketing-subtitle').textContent, /optimiser votre fiscalité en 2027/);
  dom.window.close();
});

test('tous les CTA pointent vers un unique formulaire existant et gardent le même libellé', () => {
  const dom = new JSDOM(html, { url: 'https://example.test/' });
  const { document } = dom.window;
  const ctas = [...document.querySelectorAll('[data-form-anchor]')];
  assert.ok(ctas.length >= 4, 'plusieurs CTA doivent être répartis dans la page');
  assert.ok(ctas.every(cta => cta.getAttribute('href') === '#pat-form-anchor'));
  assert.ok(ctas.every(cta => cta.dataset.formAnchor === 'pat-form-anchor'));
  assert.ok(ctas.every(cta => cta.textContent.trim() === 'Faites le point sur votre patrimoine'));
  assert.equal(document.querySelectorAll('#pat-form-anchor form[data-ubepro-lead="1"]').length, 1);
  assert.equal(document.querySelectorAll('form').length, 1, 'aucun formulaire secondaire créé');
  dom.window.close();
});

test('la section solutions contient le nouveau contenu demandé et les textes obsolètes ont disparu', () => {
  const dom = new JSDOM(html);
  const section = dom.window.document.querySelector('.pat-comparer');
  assert.ok(section);
  const accroche = section.querySelector('.pat-heading-dark strong');
  const descriptif = section.querySelector('.pat-section-sub em');
  assert.equal(accroche?.textContent,
    'Bien gérer son patrimoine, c’est être bien conseillé et avoir la liberté de comparer.');
  assert.equal(descriptif?.textContent,
    'Assurance-vie, PER individuel (PERin), immobilier : comparez les offres de différentes compagnies spécialisées en épargne et gestion de patrimoine pour choisir les solutions les plus adaptées à vos objectifs patrimoniaux et fiscaux.');
  assert.doesNotMatch(html, /Des solutions à étudier selon votre situation/);
  assert.doesNotMatch(html, /pas des recommandations personnalisées/);
  dom.window.close();
});
