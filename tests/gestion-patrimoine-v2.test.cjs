/* Test de la V2 « gestion-de-patrimoine-v2 » — ComparateurPro
   V2 est une LP COMPLÈTE avec son propre formulaire (design inspiré de
   assurance-tns-pro-v2-adw). Couvre : structure formulaire propre, absence
   de GTM (point 4), design/contexte (point 3), logo droite/haut, bouton. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const jquery = require('jquery');
const root = path.resolve(__dirname, '..');
const site = 'gestion-de-patrimoine-v2';
const wait = () => new Promise(r => setTimeout(r, 20));

async function setup(opts = {}) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, site, 'index.html'), 'utf8'), {
    url: 'https://gestion-de-patrimoine-v2.lp.comparateurpro.fr/?utm_source=campagne-test&ltm_typ=patrimoine',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  w.Element.prototype.getClientRects = () => [1];
  w.jQuery = w.$ = jquery(w);
  if (opts.cors) w.UBE_CONFIG_OVERRIDE = { leadApiMode: 'cors' };
  const requests = [];
  let sheetOk = false, sms = { status: 200, body: { success: true } };
  w.navigator.sendBeacon = (url, body) => { requests.push({ kind: 'crm', url, body }); return true; };
  const crmBodyText = async (r) => { try { return await new Promise((res, rej) => { const fr = new w.FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = rej; fr.readAsText(r.body); }); } catch (e) { return String(r.body); } };
  w.fetch = async (url, options) => {
    const kind = url.includes('smspartner') ? 'sms' : url.includes('script.google.com') ? 'sheet' : 'crm-cors';
    requests.push({ kind, url, body: options.body });
    if (kind === 'sms') return { ok: sms.status < 400, status: sms.status, text: async () => JSON.stringify(sms.body) };
    if (kind === 'sheet') return { ok: sheetOk, status: sheetOk ? 200 : 500, json: async () => ({ status: sheetOk ? 'ok' : 'error' }) };
    return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
  };
  const files = ['lead-handler.js', 'verification-sms.js', 'progression.js', 'retour-formulaire.js'];
  for (const f of files) w.eval(fs.readFileSync(path.join(root, site, f), 'utf8'));
  await wait();
  const form = w.document.getElementById('wf-form-gestion-patrimoine-v2-formly');
  const etapes = Array.prototype.slice.call(form.querySelectorAll('[data-form="step"]'));
  const stepVisible = (i) => etapes[i] && etapes[i].getClientRects().length > 0;
  // Helper progression : rend visible l'etape i (les autres cachees)
  const goTo = (i) => { etapes.forEach((el, j) => { el.style.display = (j === i) ? 'block' : 'none'; }); };
  return { w, dom, form, etapes, stepVisible, goTo, requests, sheet: (v) => { sheetOk = v; }, sms: (v) => { sms = v; }, crmBodyText };
}

async function remplir(c) {
  c.form.querySelector('input[name="mail"]').value = 'test@example.test';
  c.form.querySelector('input[name="nom"]').value = 'Test';
  c.form.querySelector('input[name="prenom"]').value = 'Marie';
  c.form.querySelector('input[name="telephone"]').value = '0607080910';
  c.form.querySelector('input[name="consentement"][value="oui"]').checked = true;
}

async function soumettre(c) {
  c.w.jQuery(c.form).trigger('submit');
  await wait(); await wait(); await wait();
}

test(`${site} : LP complete avec son propre formulaire`, async () => {
  const c = await setup();
  assert.ok(c.form, 'formulaire present');
  assert.equal(c.form.getAttribute('data-name'), 'gestion-de-patrimoine-v2-formly',
    'formName propre (chaque LP a son formulaire)');
  assert.equal(c.form.id, 'wf-form-gestion-patrimoine-v2-formly');
  assert.ok(c.etapes.length >= 9, 'etape multiple presente');
});

test(`${site} : pas de GTM / click IDs (point 4)`, async () => {
  const c = await setup();
  const html = fs.readFileSync(path.join(root, site, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /googletagmanager/i, 'pas de GTM');
  assert.doesNotMatch(html, /GTM-/i, 'pas d id GTM');
  assert.doesNotMatch(html, /name="gclid"/i, 'pas de champ gclid');
});

test(`${site} : design / contexte ameliore (point 3, inspiration assurance-tns-pro-v2-adw)`, async () => {
  const c = await setup();
  const html = fs.readFileSync(path.join(root, site, 'index.html'), 'utf8');
  assert.match(html, /v2-contact-avocat/, 'encadre contact conseiller (design tns-pro-v2-adw)');
  assert.match(html, /Contactez-nous/, 'appel contact present');
  assert.match(html, /telephone/, 'contexte mobile mentionne');
  assert.match(html, /ordinateur/, 'contexte PC mentionne');
  const css = fs.readFileSync(path.join(root, site, 'style.css'), 'utf8');
  assert.match(css, /v2-contact-avocat/, 'style encadre contact');
  assert.match(css, /@media \(max-width: 959px\)/, 'media mobile Android');
  assert.match(css, /@media \(min-width: 960px\)/, 'media desktop PC');
});

test(`${site} : logo a droite et en haut`, async () => {
  const c = await setup();
  const css = fs.readFileSync(path.join(root, site, 'style.css'), 'utf8');
  // Le header doit justifier à droite (logo à droite) et être en haut du body.
  assert.match(css, /justify-content: flex-end/, 'logo justifie a droite');
  const header = c.w.document.querySelector('.pat-header');
  assert.ok(header, 'header present (haut de page)');
});

test(`${site} : bouton de formulaire present et correct`, async () => {
  const c = await setup();
  const btn = c.form.querySelector('input[type="submit"]');
  assert.ok(btn, 'bouton submit present');
  assert.equal(btn.getAttribute('data-form'), 'submit-btn');
  assert.match(btn.getAttribute('value'), /Recevoir mon accompagnement/);
});

test(`${site} : soumission CRM/Sheets fonctionne (formulaire propre)`, async () => {
  const c = await setup();
  c.form.querySelector('input[name="reponse_1"][value="Salarié"]').checked = true;
  c.form.querySelector('input[name="reponse_2"][value="Oui"]').checked = true;
  c.form.querySelector('input[name="reponse_3"][value="Oui"]').checked = true;
  c.form.querySelector('input[name="reponse_4"][value="Oui"]').checked = true;
  c.form.querySelector('input[name="reponse_4a"][value="De 300 € à 500 € par mois"]').checked = true;
  c.form.querySelector('input[name="reponse_5"][value="Réduire mes impôts"]').checked = true;
  await remplir(c);
  c.sheet(true);
  c.form.querySelector('.sms-send').click(); await wait();
  c.sms({ status: 200, body: { success: true } });
  c.form.querySelector('.sms-code').value = '123456';
  c.form.querySelector('.sms-check').click(); await wait();
  await soumettre(c);
  const crm = c.requests.filter(r => r.kind === 'crm').pop();
  const payload = JSON.parse(await c.crmBodyText(crm)).payload;
  assert.equal(payload.data.reponse_1, 'Salarié');
  assert.equal(payload.data.telephone, '0607080910');
  assert.equal(payload.data.mail, 'test@example.test');
  assert.ok(payload.formId !== undefined, 'enveloppe CRM avec formId');
  assert.ok(payload.id, 'enveloppe CRM avec id');
});

test(`${site} : pied de page a 2026`, async () => {
  const c = await setup();
  assert.match(c.w.document.body.textContent, /Comparateurpro\.fr\s*©\s*2026/,
    'footer © 2026');
});
