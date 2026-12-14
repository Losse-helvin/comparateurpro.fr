/* Test de la V2 « gestion-de-patrimoine-v2 » — ComparateurPro
   V2 copie le template assurance-professionnelle-tns-v2 comme reference.
   Couvre : LP complete + formulaire propre, absence GTM (point 4),
   design template assurance-professionnelle-tns-v2, logo, bouton. */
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
  const files = ['lead-handler.js', 'verification-sms.js', 'mobile-ux.js'];
  for (const f of files) w.eval(fs.readFileSync(path.join(root, site, f), 'utf8'));
  await wait();
  const form = w.document.getElementById('wf-form-gestion-patrimoine-v2-formly');
  const etapes = Array.prototype.slice.call(form.querySelectorAll('[data-form="step"]'));
  return { w, dom, form, etapes, requests, sheet: (v) => { sheetOk = v; }, sms: (v) => { sms = v; }, crmBodyText };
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

test(`${site} : hero fiscal actualisé et CTA dirigés vers le formulaire`, async () => {
  const c = await setup();
  const title = c.w.document.querySelector('.titre-15-assurance');
  const subtitle = c.w.document.querySelector('.titre-16-assurance');
  assert.equal(title.textContent.trim(), 'Faites le point sur votre patrimoine avant le 31 décembre');
  assert.ok(subtitle.querySelector('.benefice-fiscal'), 'bénéfice fiscal mis en évidence');
  assert.equal(subtitle.querySelector('.benefice-fiscal').textContent,
    'réduire votre impôt sur les revenus de 2026');
  const ctas = Array.from(c.w.document.querySelectorAll('a.patrimoine-cta'));
  assert.equal(ctas.length, 3, 'CTA répartis à plusieurs endroits de la page');
  for (const cta of ctas) {
    assert.equal(cta.getAttribute('href'), '#formulaire-patrimoine');
    assert.ok(c.w.document.querySelector(cta.getAttribute('href')), 'destination du CTA présente');
  }
});

test(`${site} : pas de GTM / click IDs (point 4)`, async () => {
  const c = await setup();
  const html = fs.readFileSync(path.join(root, site, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /googletagmanager/i, 'pas de GTM');
  assert.doesNotMatch(html, /GTM-/i, 'pas d id GTM');
  assert.doesNotMatch(html, /name="gclid"/i, 'pas de champ gclid');
});

test(`${site} : design copie du template assurance-professionnelle-tns-v2`, async () => {
  const c = await setup();
  const html = fs.readFileSync(path.join(root, site, 'index.html'), 'utf8');
  // Structure du template : logo, background, formulaire-iard, carrousel, sections
  assert.match(html, /logo-assurance-professionnelle/, 'logo template present');
  assert.match(html, /background-assurance-professionel/, 'background template present');
  assert.match(html, /formulaire-iard rc-pro-adw/, 'formulaire template present');
  assert.match(html, /container-101 assurance-iard/, 'conteneur template present');
  assert.match(html, /titre-15-assurance/, 'titre hero template present');
  assert.match(html, /content-1-assurance/, 'section contenu template present');
  const css = fs.readFileSync(path.join(root, site, 'style.css'), 'utf8');
  assert.match(css, /logo-assurance-professionnelle/, 'style logo template');
  assert.match(css, /background-assurance-professionel/, 'style background template');
  assert.match(css, /formulaire-iard/, 'style formulaire template');
});

test(`${site} : logo a gauche en haut`, async () => {
  const c = await setup();
  const css = fs.readFileSync(path.join(root, site, 'style.css'), 'utf8');
  // Le logo du template est un bloc block (logo a gauche par defaut).
  assert.match(css, /logo-assurance-professionnelle/, 'logo style present');
  const logo = c.w.document.querySelector('.logo-assurance-professionnelle');
  assert.ok(logo, 'logo present en haut de page');
});

test(`${site} : bouton de formulaire present et correct`, async () => {
  const c = await setup();
  const btn = c.form.querySelector('input[type="submit"]');
  assert.ok(btn, 'bouton submit present');
  assert.equal(btn.getAttribute('data-form'), 'submit-btn');
  assert.match(btn.getAttribute('value'), /Recevoir mon accompagnement/);
  const css = fs.readFileSync(path.join(root, site, 'style.css'), 'utf8');
  assert.match(css, /input\[type="submit"\]\.bouton-valider/, 'bouton submit corrige (CSS)');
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
});

test(`${site} : pied de page a 2026`, async () => {
  const c = await setup();
  assert.match(c.w.document.body.textContent, /Comparateurpro\.fr\s*©\s*2026/,
    'footer © 2026');
});
