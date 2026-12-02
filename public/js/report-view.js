/* Umumiy to'liq hisobot ko'rinishi: host podiumда va saqlangan hisobot sahifasida ishlatiladi */
(function () {
  const { h, fmt } = window.UI;
  const t = (k, v) => window.t(k, v);
  const ic = (slug, size = 24) => h('span', { class: 'ic', html: window.ART.icon(slug, size) });

  // d = { all, summary, teams } — podium yoki saqlangan hisobot ma'lumoti. Bo'limlar massivini qaytaradi.
  function body(d) {
    const sum = d.summary || [];
    const scored = sum.filter((s) => s.scored);
    const totalAnswers = sum.reduce((a, s) => a + (s.answered || 0), 0);
    const totalScoredAns = scored.reduce((a, s) => a + (s.answered || 0), 0);
    const totalCorrect = scored.reduce((a, s) => a + (s.correctCount || 0), 0);
    const totalIncorrect = totalScoredAns - totalCorrect;
    const avgAcc = totalScoredAns ? Math.round((totalCorrect / totalScoredAns) * 100) : null;
    const tile = (slug, label, val, cls) => h('div', { class: 'rep-tile ' + (cls || '') }, ic(slug, 26),
      h('div', {}, h('div', { class: 'rep-val' }, String(val)), h('div', { class: 'rep-lbl' }, label)));

    const prow = (p) => {
      let ans = 0; let cor = 0; let tms = 0; let tn = 0;
      (p.answers || []).forEach((r, i) => {
        if (!r || r.a === null || r.a === undefined) return;
        if (sum[i] && sum[i].scored) { ans++; if (r.ok) cor++; }
        if (typeof r.ms === 'number') { tms += r.ms; tn++; }
      });
      const acc = ans ? Math.round((cor / ans) * 100) : null;
      const avg = tn ? tms / tn / 1000 : null;
      return h('tr', {}, h('td', {}, p.rank), h('td', {}, p.name),
        d.teams ? h('td', {}, t('team.' + p.team)) : null,
        h('td', {}, acc === null ? '—' : h('b', { class: acc >= 50 ? 'good' : 'bad' }, acc + '%')),
        h('td', {}, avg === null ? '—' : avg.toFixed(1) + t('rep.secShort')),
        h('td', {}, p.correct),
        h('td', {}, p.away ? h('span', { class: 'cheat-badge' }, p.away) : '0'),
        h('td', {}, h('b', {}, fmt(p.score))));
    };

    const bar = (label, count, total, state) => {
      const pct = total ? Math.round((count / total) * 100) : 0;
      return h('div', { class: 'rep-opt ' + (state || '') },
        h('span', { class: 'rep-opt-txt' }, state === 'ok' ? '✓ ' : '', label),
        h('span', { class: 'rep-bar' }, h('span', { class: 'rep-bar-fill', style: { width: pct + '%' } })),
        h('span', { class: 'rep-opt-n' }, count));
    };
    function qcard(s, n) {
      const tot = s.answered || 0;
      const rows = [];
      if ((s.type === 'quiz' || s.type === 'poll') && s.options && s.counts) {
        const corr = new Set(Array.isArray(s.correct) ? s.correct : []);
        s.options.forEach((o, i) => rows.push(bar(o, s.counts[i] || 0, tot, corr.has(i) ? 'ok' : (s.type === 'quiz' && (s.counts[i] || 0) > 0 ? 'no' : ''))));
      } else if (s.type === 'truefalse' && s.counts) {
        rows.push(bar(t('true'), s.counts.true || 0, tot, s.correct === true ? 'ok' : (s.counts.true || 0) > 0 ? 'no' : ''));
        rows.push(bar(t('false'), s.counts.false || 0, tot, s.correct === false ? 'ok' : (s.counts.false || 0) > 0 ? 'no' : ''));
      } else if (s.words && s.words.length) {
        const mx = s.words[0].count || 1;
        s.words.slice(0, 6).forEach((w) => rows.push(bar(w.text, w.count, mx, w.ok ? 'ok' : '')));
      } else if (s.avg !== null && s.avg !== undefined) {
        rows.push(h('p', { class: 'muted small' }, t('rep.avgAns') + ': ' + Math.round(s.avg * 100) / 100));
      }
      const pill = s.scored && s.correctPct !== null
        ? h('span', { class: 'rep-pill ' + (s.correctPct >= 50 ? 'good' : 'bad') }, s.correctPct + '% ' + t('correctWord'))
        : h('span', { class: 'rep-pill muted' }, t('nAnswered', { n: s.answered }));
      return h('div', { class: 'rep-q' },
        h('div', { class: 'rep-q-head' }, h('span', { class: 'rep-q-n' }, n),
          h('span', { class: 'rep-q-txt' }, s.text || t('type.' + s.type)),
          s.avgMs !== null && s.avgMs !== undefined ? h('span', { class: 'rep-q-time' }, ic('timer-clock', 16), ' ' + (s.avgMs / 1000).toFixed(1) + t('rep.secShort')) : null,
          pill),
        rows.length ? h('div', { class: 'rep-opts' }, rows) : null);
    }

    const qWrap = h('div', { class: 'rep-qs' });
    let byMissed = false;
    const fillQs = () => {
      qWrap.textContent = '';
      const order = sum.map((s, i) => ({ s, i }));
      if (byMissed) order.sort((a, b) => (b.s.scored ? 100 - (b.s.correctPct == null ? 100 : b.s.correctPct) : -1) - (a.s.scored ? 100 - (a.s.correctPct == null ? 100 : a.s.correctPct) : -1));
      order.forEach(({ s, i }) => qWrap.appendChild(qcard(s, i + 1)));
    };
    fillQs();
    const sortBtn = (label, missed) => h('button', {
      class: 'chip-btn' + (byMissed === missed ? ' on' : ''),
      onclick: (e) => { byMissed = missed; [...e.target.parentNode.children].forEach((c) => c.classList.remove('on')); e.target.classList.add('on'); fillQs(); },
    }, label);

    return [
      h('div', { class: 'rep-tiles' },
        tile('check-mark-button', t('rep.correct'), totalCorrect, 'good'),
        tile('cross-mark', t('rep.incorrect'), totalIncorrect, 'bad'),
        tile('owl', t('rep.students'), (d.all || []).length),
        tile('light-bulb', t('rep.answers'), totalAnswers),
        avgAcc !== null ? tile('bullseye', t('rep.accuracy'), avgAcc + '%') : null),
      h('h3', {}, t('perStudent')),
      h('div', { class: 'table-wrap' }, h('table', { class: 'progress-table' },
        h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, t('name')), d.teams ? h('th', {}, t('teamWord')) : null,
          h('th', {}, t('rep.accuracy')), h('th', {}, t('rep.avgTime')), h('th', {}, t('correctShort')), h('th', {}, t('guard.awayCol')), h('th', {}, t('points')))),
        h('tbody', {}, (d.all || []).map(prow)))),
      h('div', { class: 'rep-q-controls' }, h('h3', {}, t('perQuestion')),
        h('div', { class: 'sort-chips' }, sortBtn(t('rep.sortQ'), false), sortBtn(t('rep.sortMissed'), true))),
      qWrap,
    ];
  }

  window.ReportView = { body };
})();
