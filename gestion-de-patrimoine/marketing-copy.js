/* Copy marketing datée pour la LP gestion de patrimoine.
 * Le calendrier est toujours évalué dans le fuseau Europe/Paris.
 */
(function (window, document) {
  'use strict';

  var CONTENT = {
    before2027: {
      title: 'Faites le point sur votre patrimoine <span class="pat-clic">avant le 31 décembre</span>',
      subtitle: 'Échangez avec un conseiller pour identifier les décisions qui pourraient <strong class="pat-copy-highlight">réduire votre impôt sur les revenus de 2026</strong>, selon votre situation.',
      plainTitle: 'Faites le point sur votre patrimoine avant le 31 décembre'
    },
    from2027: {
      title: 'Prenez de l’avance sur vos projets patrimoniaux <span class="pat-clic">en 2027</span>',
      subtitle: 'Faites le point avec un conseiller sur votre épargne, vos placements et vos projets, et identifiez les pistes pour optimiser votre fiscalité en 2027.',
      plainTitle: 'Prenez de l’avance sur vos projets patrimoniaux en 2027'
    }
  };

  function parisDateKey(date) {
    var parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date);
    var values = {};
    parts.forEach(function (part) {
      if (part.type !== 'literal') values[part.type] = part.value;
    });
    return values.year + '-' + values.month + '-' + values.day;
  }

  function contentForDate(date) {
    return parisDateKey(date || new Date()) < '2027-01-01' ? CONTENT.before2027 : CONTENT.from2027;
  }

  function render(date) {
    var content = contentForDate(date);
    var title = document.getElementById('pat-marketing-title');
    var subtitle = document.getElementById('pat-marketing-subtitle');
    if (title) title.innerHTML = content.title;
    if (subtitle) subtitle.innerHTML = content.subtitle;
    document.title = content.plainTitle + ' — ComparateurPro';
    return content;
  }

  window.PatrimoineMarketing = {
    contentForDate: contentForDate,
    parisDateKey: parisDateKey,
    render: render
  };

  render(new Date());

  function scheduleParisMidnightRefresh() {
    var now = new Date();
    var parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(now);
    var values = {};
    parts.forEach(function (part) {
      if (part.type !== 'literal') values[part.type] = Number(part.value);
    });
    var instantAtSecond = Math.floor(now.getTime() / 1000) * 1000;
    var localTimeAsUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
    var parisOffset = localTimeAsUtc - instantAtSecond;
    var nextLocalMidnightAsUtc = Date.UTC(values.year, values.month - 1, values.day + 1);
    var delay = nextLocalMidnightAsUtc - parisOffset - now.getTime() + 50;

    window.setTimeout(function () {
      render(new Date());
      scheduleParisMidnightRefresh();
    }, Math.max(1000, delay));
  }

  // Le basculement s’effectue aussi si l’onglet reste ouvert au passage
  // à minuit, et est recontrôlé au retour dans l’onglet (timers throttlés).
  scheduleParisMidnightRefresh();
  window.addEventListener('focus', function () { render(new Date()); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) render(new Date());
  });
})(window, document);
