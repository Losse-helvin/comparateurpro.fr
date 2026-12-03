/* Test de la V2 « gestion-de-patrimoine-v2 » — ComparateurPro
   Couvre : structure wrapper (iframe + bridge.js), protocole du pont
   parent↔iframe, absence de GTM (point 4), et presence des ameliorations
   de design/contexte (point 3). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const site = 'gestion-de-patrimoine-v2';
const wait = () => new Promise(r => setTimeout(r, 20));

async function setup() {
  const dom = new JSDOM(fs.readFileSync(path.join(root, site, 'index.html'), 'utf8'), {
    url: 'https://gestion-de-patrimoine-v2.lp.comparateurpro.fr/?utm_source=campagne-test&ltm_typ=patrimoine',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  w.Element.prototype.getClientRects = () => [1];
  if (!w.crypto) w.crypto = {};
  w.crypto.randomUUID = w.crypto.randomUUID || function () {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  };
  w.fetch = async () => { throw new Error('fetch non attendu en test'); };
  // Stub contentWindow AVANT d'évaluer bridge.js : capte les postMessage.
  // contentWindow est un accesseur en jsdom : écraser via defineProperty.
  const sent = [];
  const frame = w.document.getElementById('lp-patrimoine-frame');
  Object.defineProperty(frame, 'contentWindow', {
    value: { postMessage: (msg, origin) => { sent.push({ msg, origin }); } },
    configurable: true, writable: true
  });
  w.__sent = sent;
  const bridge = fs.readFileSync(path.join(root, site, 'bridge.js'), 'utf8');
  w.eval(bridge);
  await wait();
  return { w, dom, sent };
}

test(`${site} : wrapper avec iframe cible + bridge.js`, async () => {
  const { w } = await setup();
  assert.ok(w.document.getElementById('lp-patrimoine-frame'), 'iframe present');
  const src = w.document.getElementById('lp-patrimoine-frame').getAttribute('src');
  assert.match(src, /gestion-de-patrimoine/, 'iframe charge la LP gestion-de-patrimoine');
  assert.ok(w.lpBridge, 'window.lpBridge expose');
  assert.equal(w.lpBridge.protocole, 'ubepro-assurance-v1', 'protocole du pont');
  assert.equal(w.lpBridge.frameId, 'lp-patrimoine-frame', 'id iframe dans l API QA');
  assert.equal(w.lpBridge.smsEndpoint,
    'https://mc.hellolead.pro/mon_compte/api/smspartner/envoi_code_verification.php');
});

test(`${site} : pas de GTM / click IDs (point 4)`, async () => {
  const { w } = await setup();
  const html = fs.readFileSync(path.join(root, site, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /googletagmanager/i, 'pas de GTM');
  assert.doesNotMatch(html, /GTM-/i, 'pas d id GTM');
  assert.doesNotMatch(html, /dataLayer\.push/i, 'pas de dataLayer');
  assert.doesNotMatch(html, /name="gclid"/i, 'pas de champ gclid');
});

test(`${site} : pont relaie le consentement vers l iframe`, async () => {
  const { sent } = await setup();
  const msgs = sent.map(s => s.msg);
  assert.ok(msgs.some(m => m.type === 'consent-state' || m.bridge === 'ubepro-assurance-v1'),
    'consent-state relaye vers l iframe');
  assert.ok(msgs.some(m => m.type === 'landing-url' || (m.bridge === 'ubepro-assurance-v1' && m.url)),
    'landing-url relaye vers l iframe');
});

test(`${site} : pont relaie une demande SMS (envoyer_code)`, async () => {
  const { w, sent } = await setup();
  const frame = w.document.getElementById('lp-patrimoine-frame');
  await wait();
  const init = sent.map(s => s.msg).find(m => m.type === 'bridge-init');
  assert.ok(init && typeof init.nonce === 'string', 'bridge-init avec nonce relaye');
  w.fetch = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ success: true }) });
  w.dispatchEvent(new w.MessageEvent('message', {
    source: frame.contentWindow,
    origin: 'https://gestion-de-patrimoine-v2.lp.comparateurpro.fr',
    data: {
      channel: 'ubepro-assurance-v1',
      nonce: init.nonce,
      type: 'sms-request',
      requestId: 'req-1',
      params: { action: 'envoyer_code', telephone: '0607080910' }
    }
  }));
  await wait(); await wait();
  const resp = sent.map(s => s.msg).find(m => m.type === 'sms-response' && m.requestId === 'req-1');
  assert.ok(resp, 'sms-response renvoye par le pont');
  assert.equal(resp.ok, true);
  assert.equal(resp.status, 200);
});

test(`${site} : design / contexte ameliore (point 3)`, async () => {
  const { w } = await setup();
  const html = fs.readFileSync(path.join(root, site, 'index.html'), 'utf8');
  assert.match(html, /v2-hero/, 'section hero presente');
  assert.match(html, /t[ée]l[ée]phone/, 'contexte adapte mobile mentionne');
  assert.match(html, /ordinateur/, 'contexte adapte PC mentionne');
  assert.match(html, /v2-frame-wrap/, 'conteneur iframe presente');
  const css = fs.readFileSync(path.join(root, site, 'style.css'), 'utf8');
  assert.match(css, /@media \(max-width: 959px\)/, 'media query mobile Android');
  assert.match(css, /@media \(min-width: 960px\)/, 'media query desktop PC');
});

test(`${site} : pied de page a 2026`, async () => {
  const { w } = await setup();
  assert.match(w.document.body.textContent, /Comparateurpro\.fr\s*©\s*2026/,
    'footer © 2026');
});
