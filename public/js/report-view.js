/* To'liq hisobot ko'rinishi: boshlovchi podiumida va saqlangan hisobot sahifasida.
   Bo'limlar: umumiy ko'rsatkichlar, xulosalar, o'quvchilar (har birining savol-savol javoblari),
   javoblar matritsasi (o'quvchi × savol), savollar bo'yicha tahlil, Excel'ga yuklash va chop etish. */
(function () {
  const { h, fmt } = window.UI;
  const t = (k, v) => window.t(k, v);
  const ic = (slug, size = 24) => h('span', { class: 'ic', html: window.ART.icon(slug, size) });
  const answered = (r) => r && r.a !== null && r.a !== undefined;
  const sec = (ms) => (typeof ms === 'number' ? (ms / 1000).toFixed(1) + t('rep.secShort') : '—');
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);

  // ---------- javobni matnga aylantirish ----------
  function answerText(s, r) {
    if (!r) return '';
    if (r.away) return t('rep.awayAns');
    if (!answered(r)) return r.skipped ? t('rep.skipped') : t('rep.noAnswer');
    const a = r.a;
    switch (s.type) {
      case 'quiz': return (Array.isArray(a) ? a : [a]).map((i) => (s.options && s.options[i] != null ? s.options[i] : '#' + (i + 1))).join('; ');
      case 'poll': return s.options && s.options[a] != null ? s.options[a] : '#' + (a + 1);
      case 'truefalse': return a ? t('true') : t('false');
      case 'puzzle': return Array.isArray(a) ? a.map((i) => (s.items && s.items[i] != null ? s.items[i] : i + 1)).join(' → ') : '';
      case 'slider': return String(a) + (s.unit ? ' ' + s.unit : '');
      case 'scale': return String(a) + (s.steps ? ' / ' + s.steps : '');
      case 'pin': return a && typeof a === 'object' ? `x ${Math.round(a.x * 100)}%, y ${Math.round(a.y * 100)}%` : '';
      default: return String(a);
    }
  }
  function correctText(s) {
    if (!s.scored) return '';
    switch (s.type) {
      case 'quiz': return (Array.isArray(s.correct) ? s.correct : []).map((i) => (s.options ? s.options[i] : '')).filter(Boolean).join('; ');
      case 'truefalse': return s.correct === true ? t('true') : s.correct === false ? t('false') : '';
      case 'type': return (s.accepted || []).join(' / ');
      case 'puzzle': return (s.items || []).join(' → ');
      case 'slider': return s.correct == null ? '' : String(s.correct) + (s.unit ? ' ' + s.unit : '') + (s.tolerance ? ' ±' + s.tolerance : '');
      case 'pin': return t('rep.pinArea');
      default: return '';
    }
  }
  const qLabel = (s, i) => (s.text || t('type.' + s.type));

  // ---------- har bir o'quvchi bo'yicha ko'rsatkichlar ----------
  // Imtihonda o'quvchiga faqat o'z to'plamidagi savollar berilgan
  const assigned = (p, i) => !Array.isArray(p.set) || p.set.includes(i);
  function studentStats(p, sum) {
    let ans = 0; let cor = 0; let wrong = 0; let none = 0; let tms = 0; let tn = 0; let streak = 0; let best = 0; let fastest = null;
    sum.forEach((s, i) => {
      if (!assigned(p, i)) return;
      const r = (p.answers || [])[i];
      if (answered(r) && typeof r.ms === 'number') { tms += r.ms; tn++; if (fastest === null || r.ms < fastest) fastest = r.ms; }
      if (!s.scored) return;
      if (!answered(r)) { none++; streak = 0; return; }
      ans++;
      if (r.ok) { cor++; streak++; best = Math.max(best, streak); } else { wrong++; streak = 0; }
    });
    const totalScored = sum.filter((s, i) => s.scored && assigned(p, i)).length;
    return { ans, cor, wrong, none, acc: pct(cor, totalScored), accOfAnswered: pct(cor, ans), avg: tn ? tms / tn : null, best, fastest, totalScored };
  }

  function body(d) {
    if (d.teamNames) window.TEAM_NAMES = d.teamNames;
    const sum = d.summary || [];
    const all = d.all || [];
    const scoredQs = sum.map((s, i) => ({ s, i })).filter((x) => x.s.scored);
    const st = new Map(all.map((p) => [p, studentStats(p, sum)]));
    let pass = d.exam && d.exam.grades ? d.exam.grades.pass : 60; // o'tish chegarasi, % (imtihonda — "Qoniqarli" chegarasi)

    // ---------- umumiy ----------
    const totalCorrect = all.reduce((a, p) => a + st.get(p).cor, 0);
    const totalWrong = all.reduce((a, p) => a + st.get(p).wrong, 0);
    const totalNone = all.reduce((a, p) => a + st.get(p).none, 0);
    const accs = all.map((p) => st.get(p).acc).filter((x) => x !== null).sort((a, b) => a - b);
    const avgAcc = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
    const median = accs.length ? (accs.length % 2 ? accs[(accs.length - 1) / 2] : Math.round((accs[accs.length / 2 - 1] + accs[accs.length / 2]) / 2)) : null;
    const avgScore = all.length ? Math.round(all.reduce((a, p) => a + (p.score || 0), 0) / all.length) : 0;
    const times = all.map((p) => st.get(p).avg).filter((x) => x !== null);
    const avgTime = times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;

    const tile = (slug, label, val, cls, sub) => h('div', { class: 'rep-tile ' + (cls || '') }, ic(slug, 26),
      h('div', {}, h('div', { class: 'rep-val' }, String(val)), h('div', { class: 'rep-lbl' }, label), sub ? h('div', { class: 'rep-sub' }, sub) : null));
    const passTile = h('div');
    const drawPass = () => {
      const n = all.filter((p) => (st.get(p).acc ?? -1) >= pass).length;
      passTile.replaceChildren(tile('trophy', t('rep.passed', { p: pass }), n + ' / ' + all.length, n >= all.length / 2 ? 'good' : 'bad'));
    };
    const passSel = h('select', { class: 'rep-pass-sel', 'aria-label': t('rep.passLabel'), onchange: (e) => { pass = Number(e.target.value); drawPass(); fillStudents(); fillMatrix(); } },
      [...new Set([50, 60, 70, 80, 90, pass])].sort((a, b) => a - b).map((v) => h('option', { value: v, selected: v === pass }, v + '%')));
    drawPass();

    // ---------- xulosalar ----------
    const byPct = scoredQs.filter((x) => x.s.correctPct !== null).slice().sort((a, b) => a.s.correctPct - b.s.correctPct);
    const hardest = byPct[0];
    const easiest = byPct[byPct.length - 1];
    const ranked = all.slice().filter((p) => st.get(p).acc !== null).sort((a, b) => st.get(b).acc - st.get(a).acc || (st.get(a).avg ?? 1e9) - (st.get(b).avg ?? 1e9));
    const fastest = all.slice().filter((p) => st.get(p).avg !== null).sort((a, b) => st.get(a).avg - st.get(b).avg)[0];
    const streaker = all.slice().sort((a, b) => st.get(b).best - st.get(a).best)[0];
    const needHelp = all.filter((p) => st.get(p).acc !== null && st.get(p).acc < 50);
    const insight = (slug, label, val) => h('li', {}, ic(slug, 20), h('span', {}, h('b', {}, label + ': '), val));
    const insights = h('ul', { class: 'rep-insights' },
      hardest ? insight('cross-mark', t('rep.hardest'), `№${hardest.i + 1} — ${qLabel(hardest.s)} (${hardest.s.correctPct}%)`) : null,
      easiest && easiest !== hardest ? insight('check-mark-button', t('rep.easiest'), `№${easiest.i + 1} — ${qLabel(easiest.s)} (${easiest.s.correctPct}%)`) : null,
      ranked[0] ? insight('trophy', t('rep.bestStudent'), `${ranked[0].name} (${st.get(ranked[0]).acc}%)`) : null,
      fastest ? insight('timer-clock', t('rep.fastest'), `${fastest.name} (${sec(st.get(fastest).avg)})`) : null,
      streaker && st.get(streaker).best > 1 ? insight('fire', t('rep.longestStreak'), `${streaker.name} (${st.get(streaker).best})`) : null,
      needHelp.length ? insight('light-bulb', t('rep.needHelp'), needHelp.map((p) => p.name).join(', ')) : null);

    // ---------- o'quvchilar ----------
    let sortKey = 'rank'; let sortDir = 1;
    const studentsBody = h('tbody');
    const detail = (p) => {
      const rows = sum.map((s, i) => ({ s, i })).filter(({ i }) => assigned(p, i)).map(({ s, i }) => {
        const r = (p.answers || [])[i];
        const state = !s.scored ? 'info' : !answered(r) ? 'none' : r.ok ? 'ok' : 'no';
        return h('tr', { class: 'st-' + state },
          h('td', {}, i + 1),
          h('td', { class: 'q-cell' }, qLabel(s, i)),
          h('td', {}, answerText(s, r) || '—'),
          h('td', { class: 'muted' }, correctText(s) || '—'),
          h('td', { class: 'mark' }, state === 'ok' ? '✓' : state === 'no' ? '✗' : state === 'none' ? '—' : '·'),
          h('td', {}, r && typeof r.ms === 'number' ? sec(r.ms) : '—'),
          h('td', {}, r && r.pts ? fmt(r.pts) : '0'));
      });
      return h('div', { class: 'table-wrap' }, h('table', { class: 'progress-table detail-table' },
        h('thead', {}, h('tr', {}, h('th', {}, '№'), h('th', {}, t('rep.question')), h('th', {}, t('rep.theirAnswer')), h('th', {}, t('rep.rightAnswer')),
          h('th', {}, ''), h('th', {}, t('rep.time')), h('th', {}, t('points')))),
        h('tbody', {}, rows)));
    };
    const cols = [
      ['rank', '#', (p) => p.rank],
      ['name', t('name'), (p) => p.name],
      ...(d.teams ? [['team', t('teamWord'), (p) => t('team.' + p.team)]] : []),
      ['acc', t('rep.accuracy'), (p) => st.get(p).acc ?? -1],
      ['cor', t('correctShort'), (p) => st.get(p).cor],
      ['wrong', t('rep.incorrect'), (p) => st.get(p).wrong],
      ['none', t('rep.noAnswerShort'), (p) => st.get(p).none],
      ['avg', t('rep.avgTime'), (p) => st.get(p).avg ?? 1e12],
      ['best', t('rep.streak'), (p) => st.get(p).best],
      ['away', t('guard.awayCol'), (p) => p.away || 0],
      ['score', t('points'), (p) => p.score || 0],
    ];
    const isExam = d.mode === 'exam';
    if (isExam) cols.splice(cols.findIndex((c) => c[0] === 'acc'), 0, ['grade', t('exam.gradeCol'), (p) => ['fail', 'satisfactory', 'good', 'excellent'].indexOf(p.grade)]);
    function fillStudents() {
      const col = cols.find((c) => c[0] === sortKey) || cols[0];
      const list = all.slice().sort((a, b) => {
        const x = col[2](a); const y = col[2](b);
        return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sortDir;
      });
      studentsBody.replaceChildren(...list.flatMap((p) => {
        const s = st.get(p);
        const passed = s.acc !== null && s.acc >= pass;
        const drow = h('tr', { class: 'st-detail hidden' }, h('td', { colspan: cols.length + 1 }, detail(p)));
        const toggle = () => { drow.classList.toggle('hidden'); btn.setAttribute('aria-expanded', String(!drow.classList.contains('hidden'))); btn.textContent = drow.classList.contains('hidden') ? '▸' : '▾'; };
        const btn = h('button', { class: 'row-toggle', 'aria-expanded': 'false', 'aria-label': t('rep.showAnswers', { name: p.name }), onclick: toggle }, '▸');
        const row = h('tr', { class: 'st-row' + (passed ? ' passed' : s.acc !== null ? ' failed' : '') },
          h('td', {}, btn),
          h('td', {}, p.rank),
          h('td', { class: 'name-cell', onclick: toggle }, p.name),
          d.teams ? h('td', {}, t('team.' + p.team)) : null,
          isExam ? h('td', {}, h('span', { class: 'grade-pill g-' + (p.grade || 'fail') }, t('grade.' + (p.grade || 'fail')))) : null,
          h('td', {}, s.acc === null ? '—' : h('b', { class: passed ? 'good' : 'bad' }, s.acc + '%')),
          h('td', {}, s.cor + (s.totalScored ? ' / ' + s.totalScored : '')),
          h('td', {}, s.wrong),
          h('td', {}, s.none),
          h('td', {}, s.avg === null ? '—' : sec(s.avg)),
          h('td', {}, s.best),
          h('td', {}, p.away ? h('span', { class: 'cheat-badge' }, p.away) : '0'),
          h('td', {}, h('b', {}, fmt(p.score))));
        return [row, drow];
      }));
    }
    const head = h('tr', {}, h('th', {}, ''), ...cols.map(([key, label]) => h('th', {},
      h('button', { class: 'th-sort', onclick: () => { if (sortKey === key) sortDir = -sortDir; else { sortKey = key; sortDir = key === 'name' || key === 'rank' || key === 'avg' ? 1 : -1; } fillStudents(); } }, label))));
    fillStudents();
    const expandAll = h('button', { class: 'chip-btn', onclick: () => {
      const open = [...studentsBody.querySelectorAll('.st-detail.hidden')].length > 0;
      studentsBody.querySelectorAll('.st-detail').forEach((r) => r.classList.toggle('hidden', !open));
      studentsBody.querySelectorAll('.row-toggle').forEach((b) => { b.textContent = open ? '▾' : '▸'; b.setAttribute('aria-expanded', String(open)); });
    } }, t('rep.expandAll'));

    // ---------- matritsa ----------
    const matrix = h('div', { class: 'table-wrap matrix-wrap' });
    function fillMatrix() {
      const list = all.slice().sort((a, b) => (a.rank || 0) - (b.rank || 0));
      const headRow = h('tr', {}, h('th', { class: 'mx-name' }, t('name')),
        ...sum.map((s, i) => h('th', { title: qLabel(s, i), class: s.scored ? '' : 'mx-info' }, i + 1)), h('th', {}, '%'));
      const rows = list.map((p) => h('tr', {}, h('th', { class: 'mx-name', scope: 'row' }, p.name),
        ...sum.map((s, i) => {
          const r = (p.answers || [])[i];
          const state = !s.scored || !assigned(p, i) ? 'info' : !answered(r) ? 'none' : r.ok ? 'ok' : 'no';
          return h('td', { class: 'mx-' + state, title: `№${i + 1}: ${answerText(s, r) || '—'}` }, state === 'ok' ? '✓' : state === 'no' ? '✗' : state === 'none' ? '—' : '·');
        }),
        h('td', { class: 'mx-pct ' + ((st.get(p).acc ?? -1) >= pass ? 'good' : 'bad') }, st.get(p).acc === null ? '—' : st.get(p).acc + '%')));
      const foot = h('tr', { class: 'mx-foot' }, h('th', { class: 'mx-name' }, t('rep.correctPct')),
        ...sum.map((s) => h('td', { class: s.correctPct == null ? '' : s.correctPct >= 50 ? 'good' : 'bad' }, s.correctPct == null ? '' : s.correctPct)), h('td', {}, avgAcc ?? ''));
      matrix.replaceChildren(h('table', { class: 'matrix' }, h('thead', {}, headRow), h('tbody', {}, rows), h('tfoot', {}, foot)));
    }
    fillMatrix();

    // ---------- savollar ----------
    const bar = (label, count, total, state) => {
      const p = total ? Math.round((count / total) * 100) : 0;
      return h('div', { class: 'rep-opt ' + (state || '') },
        h('span', { class: 'rep-opt-txt' }, state === 'ok' ? '✓ ' : '', label),
        h('span', { class: 'rep-bar' }, h('span', { class: 'rep-bar-fill', style: { width: p + '%' } })),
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
      const i = n - 1;
      const missed = s.scored ? all.filter((p) => assigned(p, i) && answered((p.answers || [])[i]) && !p.answers[i].ok).map((p) => p.name) : [];
      const silent = s.scored ? all.filter((p) => assigned(p, i) && !answered((p.answers || [])[i])).map((p) => p.name) : [];
      const pill = s.scored && s.correctPct !== null
        ? h('span', { class: 'rep-pill ' + (s.correctPct >= 50 ? 'good' : 'bad') }, s.correctPct + '% ' + t('correctWord'))
        : h('span', { class: 'rep-pill muted' }, t('nAnswered', { n: s.answered }));
      return h('div', { class: 'rep-q' },
        h('div', { class: 'rep-q-head' }, h('span', { class: 'rep-q-n' }, n),
          h('span', { class: 'rep-q-txt' }, qLabel(s, i)),
          s.avgMs !== null && s.avgMs !== undefined ? h('span', { class: 'rep-q-time' }, ic('timer-clock', 16), ' ' + sec(s.avgMs)) : null,
          pill),
        rows.length ? h('div', { class: 'rep-opts' }, rows) : null,
        s.scored && !s.options && correctText(s) ? h('p', { class: 'rep-right small' }, h('b', {}, t('rep.rightAnswer') + ': '), correctText(s)) : null,
        missed.length ? h('p', { class: 'rep-who small' }, h('b', {}, t('rep.missedBy', { n: missed.length }) + ': '), missed.join(', ')) : null,
        silent.length ? h('p', { class: 'rep-who muted small' }, h('b', {}, t('rep.silentBy', { n: silent.length }) + ': '), silent.join(', ')) : null);
    }
    const qWrap = h('div', { class: 'rep-qs' });
    let byMissed = false;
    const fillQs = () => {
      const order = sum.map((s, i) => ({ s, i }));
      if (byMissed) order.sort((a, b) => (b.s.scored ? 100 - (b.s.correctPct == null ? 100 : b.s.correctPct) : -1) - (a.s.scored ? 100 - (a.s.correctPct == null ? 100 : a.s.correctPct) : -1));
      qWrap.replaceChildren(...order.map(({ s, i }) => qcard(s, i + 1)));
    };
    fillQs();
    const sortBtn = (label, missed) => h('button', {
      class: 'chip-btn' + (byMissed === missed ? ' on' : ''),
      onclick: (e) => { byMissed = missed; [...e.target.parentNode.children].forEach((c) => c.classList.remove('on')); e.target.classList.add('on'); fillQs(); },
    }, label);

    // ---------- Excel ----------
    function exportXlsx() {
      const title = d.title || t('fullReport');
      const S = { ok: 2, no: 3, none: 4 };
      const summarySheet = { name: t('rep.xSummary'), widths: [34, 50], freeze: false, rows: [
        [t('rep.xField'), t('rep.xValue')],
        [t('rep.xQuiz'), title],
        [t('rep.xDate'), d.at ? new Date(d.at).toLocaleString() : new Date().toLocaleString()],
        [t('rep.students'), all.length],
        [t('rep.xQuestions'), sum.length],
        [t('rep.accuracy') + ' (%)', avgAcc ?? ''],
        [t('rep.median') + ' (%)', median ?? ''],
        [t('rep.avgScore'), avgScore],
        [t('rep.avgTime') + ' (s)', avgTime === null ? '' : Number((avgTime / 1000).toFixed(1))],
        [t('rep.correct'), totalCorrect], [t('rep.incorrect'), totalWrong], [t('rep.noAnswerShort'), totalNone],
        [t('rep.passed', { p: pass }), all.filter((p) => (st.get(p).acc ?? -1) >= pass).length],
        hardest ? [t('rep.hardest'), `№${hardest.i + 1} ${qLabel(hardest.s)} (${hardest.s.correctPct}%)`] : [],
        easiest ? [t('rep.easiest'), `№${easiest.i + 1} ${qLabel(easiest.s)} (${easiest.s.correctPct}%)`] : [],
      ] };
      const list = all.slice().sort((a, b) => (a.rank || 0) - (b.rank || 0));
      const studentsSheet = { name: t('perStudent'), widths: [6, 26, 12, 12, 10, 12, 12, 14, 10, 10, 12], rows: [
        ['#', t('name'), ...(isExam ? [t('exam.gradeCol')] : []), t('rep.accuracy') + ' %', t('correctShort'), t('rep.incorrect'), t('rep.noAnswerShort'), t('rep.avgTime') + ' (s)', t('rep.streak'), t('guard.awayCol'), t('points'), t('rep.xStatus')],
        ...list.map((p) => { const s = st.get(p); const ok = (s.acc ?? -1) >= pass; return [p.rank, p.name, ...(isExam ? [{ v: t('grade.' + (p.grade || 'fail')), s: p.grade === 'fail' ? 3 : 2 }] : []), s.acc ?? '', s.cor, s.wrong, s.none, s.avg === null ? '' : Number((s.avg / 1000).toFixed(1)), s.best, p.away || 0, p.score || 0, { v: ok ? t('rep.xPass') : t('rep.xFail'), s: ok ? 2 : 3 }]; }),
      ] };
      const answersSheet = { name: t('rep.xAnswers'), widths: [26, ...sum.map(() => 22), 10], rows: [
        [t('name'), ...sum.map((s, i) => `${i + 1}. ${qLabel(s, i)}`.slice(0, 120)), '%'],
        [{ v: t('rep.rightAnswer'), s: 1 }, ...sum.map((s) => ({ v: correctText(s) || '—', s: 1 })), ''],
        ...list.map((p) => [p.name, ...sum.map((s, i) => {
          const r = (p.answers || [])[i];
          if (!assigned(p, i)) return { v: '·', s: 0 };
          const state = !s.scored ? null : !answered(r) ? 'none' : r.ok ? 'ok' : 'no';
          const mark = state === 'ok' ? '✓ ' : state === 'no' ? '✗ ' : '';
          return { v: mark + (answerText(s, r) || '—'), s: state ? S[state] : 0 };
        }), st.get(p).acc ?? '']),
      ] };
      const questionsSheet = { name: t('perQuestion'), widths: [5, 50, 14, 30, 12, 10, 10, 12, 40], rows: [
        ['№', t('rep.question'), t('rep.xType'), t('rep.rightAnswer'), t('rep.correctPct'), t('rep.correct'), t('rep.answers'), t('rep.avgTime') + ' (s)', t('rep.xMissedNames')],
        ...sum.map((s, i) => [i + 1, qLabel(s, i), t('type.' + s.type), correctText(s), s.correctPct ?? '', s.correctCount ?? '', s.answered ?? '', s.avgMs == null ? '' : Number((s.avgMs / 1000).toFixed(1)),
          s.scored ? all.filter((p) => answered((p.answers || [])[i]) && !p.answers[i].ok).map((p) => p.name).join(', ') : '']),
      ] };
      const safe = String(title).replace(/[^\p{L}\p{N} _.-]+/gu, ' ').trim().slice(0, 60) || 'Quizaru';
      window.XLSX_LITE.download([summarySheet, studentsSheet, answersSheet, questionsSheet], `${safe} - ${t('fullReport')}.xlsx`);
    }

    return [
      h('div', { class: 'rep-toolbar no-print' },
        h('label', { class: 'rep-pass' }, t('rep.passLabel') + ' ', passSel),
        h('span', { class: 'spacer' }),
        window.XLSX_LITE ? h('button', { class: 'btn btn-accent small', onclick: exportXlsx }, ic('pencil', 20), ' ', t('rep.excel')) : null,
        h('button', { class: 'btn btn-ghost small', onclick: () => window.print() }, '🖨 ', t('rep.print'))),
      h('div', { class: 'rep-tiles' },
        tile('owl', t('rep.students'), all.length),
        avgAcc !== null ? tile('bullseye', t('rep.accuracy'), avgAcc + '%', avgAcc >= 50 ? 'good' : 'bad', median !== null ? t('rep.median') + ': ' + median + '%' : null) : null,
        passTile,
        tile('check-mark-button', t('rep.correct'), totalCorrect, 'good'),
        tile('cross-mark', t('rep.incorrect'), totalWrong, 'bad'),
        totalNone ? tile('hourglass-done', t('rep.noAnswerShort'), totalNone) : null,
        tile('glowing-star', t('rep.avgScore'), fmt(avgScore)),
        avgTime !== null ? tile('timer-clock', t('rep.avgTime'), sec(avgTime)) : null),
      insights.children.length ? h('div', { class: 'rep-insights-box' }, h('h3', {}, t('rep.insights')), insights) : null,
      h('div', { class: 'rep-q-controls' }, h('h3', {}, t('perStudent')), h('div', { class: 'sort-chips no-print' }, expandAll)),
      h('p', { class: 'muted small no-print' }, t('rep.studentsHint')),
      h('div', { class: 'table-wrap' }, h('table', { class: 'progress-table students-table' }, h('thead', {}, head), studentsBody)),
      scoredQs.length && all.length ? h('h3', {}, t('rep.matrix')) : null,
      scoredQs.length && all.length ? h('p', { class: 'muted small no-print' }, t('rep.matrixHint')) : null,
      scoredQs.length && all.length ? matrix : null,
      h('div', { class: 'rep-q-controls' }, h('h3', {}, t('perQuestion')),
        h('div', { class: 'sort-chips no-print' }, sortBtn(t('rep.sortQ'), false), sortBtn(t('rep.sortMissed'), true))),
      qWrap,
    ];
  }

  window.ReportView = { body, answerText, correctText, studentStats };
})();
