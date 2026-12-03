/* Test de la LP « gestion-de-patrimoine » — ComparateurPro
   Couvre : structure HTML (questions/réponses), soumission CRM/Sheets,
   validation, vérification SMS, honeypot, tracking, progression et
   conservation des réponses (retour-formulaire.js). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const jquery = require('jquery');
const root = path.resolve(__dirname, '..');
const site = 'gestion-de-patrimoine';
const wait = () => new Promise(r => setTimeout(r, 20));

async function setup(opts = {}) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, site, 'index.html'), 'utf8'), {
    url: 'https://example.test/?utm_source=campagne-test&gclid=abc123&ltm_typ=patrimoine',
    runScripts: 'outside-only'
  });
  const w = dom.window;
  w.Element.prototype.getClientRects = () => [1];
  w.jQuery = w.$ = jquery(w);
  w.dataLayer = [];
  if (opts.cors) w.UBE_CONFIG_OVERRIDE = { leadApiMode: 'cors' };
  const requests = [];
  let sheetOk = false, sms = { status: 200, body: { success: true } };
  w.navigator.sendBeacon = (url, body) => { requests.push({ kind: 'crm', url, body }); return true; };
  const crmBodyText = async (r) => { try { return await new Promise((res, rej) => { const fr = new w.FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = rej; fr.readAsText(r.body); }); } catch (e) { return String(r.body); } };
  w.fetch = async (url, options) => {
    const kind = url.includes('smspartner') ? 'sms' : url.includes('script.google.com') ? 'sheet' : 'crm-cors';
    requests.push({ kind, url, body: options.body });
    if (kind === 'sms') {
      return { ok: sms.status < 400, status: sms.status, text: async () => JSON.stringify(sms.body) };
    }
    if (kind === 'sheet') return { ok: sheetOk, status: sheetOk ? 200 : 500, json: async () => ({ status: sheetOk ? 'ok' : 'error' }) };
    if (opts.cors) return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
    throw new Error('Unexpected CRM fetch');
  };
  w.eval(fs.readFileSync(path.join(root, site, 'lead-handler.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(root, site, 'verification-sms.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(root, site, 'retour-formulaire.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(root, site, 'progression.js'), 'utf8'));
  w.dispatchEvent(new w.Event('DOMContentLoaded'));
  await wait(); w.dispatchEvent(new w.Event('load')); await wait();
  const form = w.document.querySelector('form[data-ubepro-lead="1"]');
  assert.ok(form && w.smsVerification, 'le formulaire et le module SMS doivent exister');
  return { w, dom, form, requests, sheet: v => { sheetOk = v; }, sms: v => { sms = v; }, crmBodyText };
}

async function remplir(c) {
  for (const [name, value] of Object.entries({ telephone: '0607080910', mail: 'test@example.test', nom: 'Test', prenom: 'Marie' })) {
    const el = c.form.querySelector(`[name="${name}"]`); if (el) el.value = value;
  }
  const consent = c.form.querySelector('[name="consentement"][value="oui"]'); if (consent) consent.checked = true;
}
async function envoyerCode(c) { c.form.querySelector('.sms-send').click(); await wait(); }
async function verifier(c) { c.form.querySelector('.sms-code').value = '123456'; c.form.querySelector('.sms-check').click(); await wait(); }
async function soumettre(c) { c.w.jQuery(c.form).trigger('submit'); await wait(); }
function erreurVisible(c) {
  // Le lead-handler injecte son message d'erreur (role=status) après le champ
  // téléphone ; le module SMS a aussi un role=status (message de vérification).
  // Ne prendre que celui du lead-handler (pas de classe sms-message).
  const els = Array.prototype.slice.call(c.form.querySelectorAll('[role="status"]'))
    .filter(e => !e.classList.contains('sms-message'));
  const vu = els.find(e => e.textContent && e.textContent.trim());
  return vu ? vu.textContent : '';
}

test(`${site} : structure du formulaire (6 questions, libellés exacts, réponses complètes)`, async () => {
  const c = await setup();
  const form = c.form;
  // Libelles des questions
  const libelles = {};
  form.querySelectorAll('input[name^="question_"]').forEach(el => libelles[el.name] = el.value);
  assert.deepEqual(libelles, {
    question_1: 'Quelle est votre situation professionnelle actuelle ?',
    question_2: 'Souhaitez-vous faire le point avec un expert en gestion de patrimoine pour identifier les pistes d’optimisation adaptées à votre situation ?',
    question_3: 'Disposez-vous actuellement de plus de 5 000 € à investir ?',
    question_4: 'Avez-vous la possibilité d’épargner régulièrement ?',
    question_4a: 'Quel montant pouvez-vous épargner chaque mois ?',
    question_5: 'Quel est votre objectif principal ?'
  });
  // Réponses Q1
  const q1 = Array.prototype.map.call(form.querySelectorAll('input[name="reponse_1"]'), i => i.value);
  assert.deepEqual(q1, ['Salarié', 'Chef d’entreprise, salarié ou non salarié', 'Profession libérale', 'Retraité', 'Autre statut']);
  // Réponses Q2/Q3/Q4
  for (const q of ['reponse_2', 'reponse_3', 'reponse_4']) {
    const vals = Array.prototype.map.call(form.querySelectorAll(`input[name="${q}"]`), i => i.value);
    assert.deepEqual(vals, ['Oui', 'Non'], `${q} doit proposer Oui/Non`);
  }
  // Réponses Q4a
  const q4a = Array.prototype.map.call(form.querySelectorAll('input[name="reponse_4a"]'), i => i.value);
  assert.deepEqual(q4a, [
    'Moins de 100 € par mois', 'De 100 € à 200 € par mois', 'De 200 € à 300 € par mois',
    'De 300 € à 500 € par mois', 'De 500 € à 1 000 € par mois', 'De 1 000 € à 2 000 € par mois',
    'Plus de 2 000 € par mois'
  ]);
  // Réponses Q5
  const q5 = Array.prototype.map.call(form.querySelectorAll('input[name="reponse_5"]'), i => i.value);
  assert.deepEqual(q5, ['Réduire mes impôts', 'Préparer ma retraite', 'Investir dans l’immobilier',
    'Placer une somme disponible', 'Optimiser la transmission de mon patrimoine',
    'Être conseillé pour optimiser mon patrimoine dans son ensemble']);
});

test(`${site} : conditionnalité Q4 → Q4a (data-go-to) et navigation étape→étape`, async () => {
  const c = await setup();
  const form = c.form;
  // Q4 Oui doit pointer vers step-4a, Q4 Non vers step-5
  const oui = form.querySelector('input[name="reponse_4"][value="Oui"]');
  const non = form.querySelector('input[name="reponse_4"][value="Non"]');
  assert.equal(oui.getAttribute('data-go-to'), 'step-4a');
  assert.equal(non.getAttribute('data-go-to'), 'step-5');
  // Existence des étapes cibles
  const reponses = Array.prototype.map.call(form.querySelectorAll('[data-form="step"] [data-answer]'), el => el.getAttribute('data-answer'));
  assert.ok(reponses.includes('step-4a'), 'l’étape Q4a doit exister');
  assert.ok(reponses.includes('step-5'), 'l’étape Q5 doit exister');
  // Étapes enchaînées : chaque étape contient un contenu data-go-to vers la suivante
  const contenus = Array.prototype.slice.call(form.querySelectorAll('[data-answer]'));
  assert.equal(contenus.length, 9, '9 contenus d’étape attendus');
});

test(`${site} : soumission bloquée sans vérification SMS, puis confirmation Sheets obligatoire (no-cors)`, async () => {
  const c = await setup();
  await remplir(c);
  await soumettre(c);
  assert.equal(c.requests.length, 0, 'aucun envoi avant vérification SMS');
  await envoyerCode(c);
  assert.equal(c.requests[0].kind, 'sms');
  assert.equal(c.requests[0].body.get('action'), 'envoyer_code');
  assert.equal(c.requests[0].body.get('telephone'), '0607080910');
  c.sms({ status: 422, body: { message: 'Code invalide' } });
  await verifier(c);
  assert.match(c.form.querySelector('.sms-message').textContent, /Code invalide/);
  assert.equal(c.w.smsVerification.estVerifie(), false);
  c.sms({ status: 200, body: { success: true } });
  await verifier(c);
  assert.equal(c.w.smsVerification.estVerifie(), true);
  // Sheets en échec → pas de confirmation
  c.sheet(false);
  await soumettre(c);
  assert.ok(c.requests.some(r => r.kind === 'crm'), 'le beacon CRM est envoyé');
  assert.ok(!c.form.parentElement.querySelector('.w-form-done').style.display || c.form.parentElement.querySelector('.w-form-done').style.display === 'none');
  // Sheets OK → confirmation
  c.sheet(true);
  await soumettre(c);
  const done = c.form.parentElement.querySelector('.w-form-done');
  assert.equal(done.style.display, 'block', 'le message de confirmation doit s’afficher');
  const crm = c.requests.filter(r => r.kind === 'crm').pop();
  assert.ok(crm, 'un envoi CRM a été effectué');
});

test(`${site} : payload CRM complet (réponses, tracking, formId)`, async () => {
  const c = await setup();
  c.form.querySelector('input[name="reponse_1"][value="Salarié"]').checked = true;
  c.form.querySelector('input[name="reponse_2"][value="Oui"]').checked = true;
  c.form.querySelector('input[name="reponse_3"][value="Oui"]').checked = true;
  c.form.querySelector('input[name="reponse_4"][value="Oui"]').checked = true;
  c.form.querySelector('input[name="reponse_4a"][value="De 300 € à 500 € par mois"]').checked = true;
  c.form.querySelector('input[name="reponse_5"][value="Réduire mes impôts"]').checked = true;
  await remplir(c);
  c.sheet(true);
  await envoyerCode(c); c.sms({ status: 200, body: { success: true } }); await verifier(c);
  await soumettre(c);
  const crm = c.requests.filter(r => r.kind === 'crm').pop();
  const payload = JSON.parse(await c.crmBodyText(crm)).payload;
  assert.equal(payload.data.reponse_1, 'Salarié');
  assert.equal(payload.data.reponse_2, 'Oui');
  assert.equal(payload.data.reponse_3, 'Oui');
  assert.equal(payload.data.reponse_4, 'Oui');
  assert.equal(payload.data.reponse_4a, 'De 300 € à 500 € par mois');
  assert.equal(payload.data.reponse_5, 'Réduire mes impôts');
  assert.equal(payload.data.question_4a, 'Quel montant pouvez-vous épargner chaque mois ?');
  assert.match(payload.data.autre_info_fj, /épargner régulièrement\s*:\s*Oui/);
  assert.match(payload.data.autre_info_fj, /objectif principal\s*:\s*Réduire mes impôts/);
  assert.equal(payload.data.source, 'campagne-test');
  assert.equal(payload.data.gclid, undefined, 'le gclid (clic) doit être retiré (point 4)');
  assert.equal(payload.data.telephone, '0607080910');
  assert.equal(payload.data.telephone_verifie, 'oui');
  assert.equal(payload.data.mail, 'test@example.test');
  assert.equal(payload.data.nom, 'Test');
  assert.equal(payload.data.prenom, 'Marie');
  assert.equal(payload.data.consentement, 'oui');
});

test(`${site} : validation (email invalide, téléphone invalide, consentement)`, async () => {
  const c = await setup();
  const crmCount = () => c.requests.filter(r => r.kind === 'crm').length;
  // Email invalide
  c.form.querySelector('[name="mail"]').value = 'pas-un-mail';
  c.form.querySelector('[name="telephone"]').value = '0607080910';
  await soumettre(c);
  assert.equal(crmCount(), 0);
  assert.match(erreurVisible(c), /e-mail valide/i);
  // Téléphone invalide
  c.form.querySelector('[name="mail"]').value = 'test@example.test';
  c.form.querySelector('[name="telephone"]').value = '12345';
  await soumettre(c);
  assert.equal(crmCount(), 0);
  assert.match(erreurVisible(c), /téléphone/i);
  // Consentement refusé (après vérification SMS, qui est contrôlée avant le consentement)
  c.form.querySelector('[name="telephone"]').value = '0607080910';
  c.sheet(true);
  await envoyerCode(c); c.sms({ status: 200, body: { success: true } }); await verifier(c);
  c.form.querySelector('[name="consentement"][value="oui"]').checked = false;
  c.form.querySelector('[name="consentement"][value="non"]').checked = true;
  await soumettre(c);
  assert.equal(crmCount(), 0);
  assert.match(erreurVisible(c), /consentement|termes/i);
});

test(`${site} : honeypot rempli → pas d’envoi`, async () => {
  const c = await setup();
  await remplir(c);
  c.form.querySelector('input[name="website"]').value = 'spam';
  c.sheet(true);
  await envoyerCode(c); c.sms({ status: 200, body: { success: true } }); await verifier(c);
  await soumettre(c);
  assert.equal(c.requests.filter(r => r.kind === 'crm').length, 0, 'le honeypot doit bloquer l’envoi');
});

test(`${site} : tracking — GTM retiré, source utm/ltm conservée`, async () => {
  const c = await setup();
  await remplir(c);
  c.sheet(true);
  await envoyerCode(c); c.sms({ status: 200, body: { success: true } }); await verifier(c);
  await soumettre(c);
  // Point 4 : la fonctionnalité GTM est retirée — aucun événement n'est poussé.
  const events = (c.w.dataLayer || []).filter(e => e && e.event);
  assert.equal(events.length, 0, 'aucun événement GTM ne doit être poussé (retrait point 4)');
  // Le tracking de source (utm/ltm) reste opérationnel pour le CRM / Sheets.
  const insp = c.w.lpTracking.inspect();
  assert.equal(insp.values.utm_source, 'campagne-test');
  assert.equal(insp.values.ltm_typ, 'patrimoine');
  assert.equal(insp.values.gclid, undefined, 'le gclid (clic) doit être absent du tracking');
});

test(`${site} : conservation des réponses après « Précédent »`, async () => {
  const c = await setup();
  const form = c.form;
  const q1 = form.querySelector('input[name="reponse_1"][value="Retraité"]');
  q1.checked = true;
  // Simule la navigation : étape 2 visible, étape 1 cachée
  const steps = Array.prototype.slice.call(form.querySelectorAll('[data-form="step"]'));
  const etape1 = steps[0], etape2 = steps[1];
  etape1.style.display = 'none';
  etape2.style.display = 'block';
  // Clic sur Précédent
  const back = etape2.querySelector('[data-form="back-btn"]');
  back.click();
  await wait();
  assert.equal(q1.checked, true, 'la réponse sélectionnée doit être conservée');
});

test(`${site} : indicateur de progression (progression.js)`, async () => {
  const c = await setup();
  const form = c.form;
  const steps = Array.prototype.slice.call(form.querySelectorAll('[data-form="step"]'));
  steps.forEach(s => { s._rects = []; Object.defineProperty(s, 'getClientRects', { value: () => s._rects, configurable: true }); });
  const fill = c.w.document.getElementById('pat-progress-fill');
  const text = c.w.document.getElementById('pat-progress-text');
  assert.ok(fill && text, 'l’indicateur de progression doit exister');
  // Étape 1 visible (par défaut)
  steps.forEach((s, i) => s._rects = i === 0 ? [1] : []);
  c.w.dispatchEvent(new c.w.Event('resize')); await wait();
  assert.equal(text.textContent, 'Étape 1 sur 9');
  // Étape 5 visible
  steps.forEach((s, i) => s._rects = i === 4 ? [1] : []);
  c.w.dispatchEvent(new c.w.Event('resize')); await wait();
  assert.equal(text.textContent, 'Étape 5 sur 9');
  // Confirmation
  const done = form.parentElement.querySelector('.w-form-done');
  done.style.display = 'block';
  Object.defineProperty(done, 'getClientRects', { value: () => [1], configurable: true });
  await wait();
  assert.equal(text.textContent, 'Demande envoyée');
});

test(`${site} : fichiers de ressources présents (CSS, JS, images, fonts)`, () => {
  const base = path.join(root, site);
  for (const f of ['index.html', 'style.css', 'script.js', 'lead-handler.js', 'verification-sms.js', 'mobile-ux.js', 'retour-formulaire.js', 'progression.js', 'fonts-global.css', 'robots.txt', 'sitemap.xml']) {
    assert.ok(fs.existsSync(path.join(base, f)), `${f} doit exister`);
  }
  for (const f of ['img/hero-patrimoine.jpg', 'img/accompagnement-patrimoine.jpg', 'img/black_logo_comparateurpro.png', 'img/favicon.png', 'img/webclip.png']) {
    assert.ok(fs.existsSync(path.join(base, f)), `${f} doit exister`);
  }
  assert.ok(fs.readdirSync(path.join(base, 'fonts')).length > 0, 'les polices doivent être rapatriées');
});
