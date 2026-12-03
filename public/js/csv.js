/* CSV import: shablon, parser va savollarга aylantirish. Brauzer (window.QWCSV) va Node (module.exports) uchun. */
(function (root) {
  'use strict';

  // Ajratgich: vergul, nuqta-vergul yoki tab (Excel ba'zan ; ishlatadi)
  function detectDelim(text) {
    const first = String(text).replace(/^﻿/, '').split(/\r?\n/)[0] || '';
    const count = (ch) => (first.split(ch).length - 1);
    const semi = count(';'); const comma = count(','); const tab = count('\t');
    if (semi > comma && semi >= tab) return ';';
    if (tab > comma && tab > semi) return '\t';
    return ',';
  }

  // RFC4180 uslubidagi parser (qo'shtirnoq, ichki ajratgich, CRLF)
  function parse(text, delim) {
    text = String(text).replace(/^﻿/, '');
    const d = delim || detectDelim(text);
    const rows = []; let row = []; let field = ''; let i = 0; let inQ = false;
    while (i < text.length) {
      const c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i += 2; continue; } inQ = false; i++; continue; }
        field += c; i++; continue;
      }
      if (c === '"') { inQ = true; i++; continue; }
      if (c === d) { row.push(field); field = ''; i++; continue; }
      if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
      if (c === '\r') { if (text[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
      field += c; i++;
    }
    row.push(field); rows.push(row);
    while (rows.length && rows[rows.length - 1].every((x) => String(x).trim() === '')) rows.pop();
    return rows;
  }

  function esc(cell) {
    const s = String(cell == null ? '' : cell);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(rows) {
    return rows.map((r) => r.map(esc).join(',')).join('\r\n');
  }

  // Qatorlarni quiz savollariga aylantiradi. Ustun tartibi:
  // [0] raqam (e'tiborsiz) [1] matn [2..5] javoblar [6] vaqt [7] to'g'ri raqamlar ("1,4")
  function rowsToQuestions(rows, opts) {
    opts = opts || {};
    const defaultTime = opts.defaultTime || 20;
    const out = []; const errors = [];
    let headerSkipped = false;
    rows.forEach((row, idx) => {
      if (!row || row.every((c) => String(c == null ? '' : c).trim() === '')) return;
      const cell = (n) => String(row[n] == null ? '' : row[n]).trim();
      const text = cell(1);
      const answers = [cell(2), cell(3), cell(4), cell(5)].filter((a) => a !== '');
      const correctRaw = cell(7);
      const correctIdx = correctRaw.split(/[,;\s]+/).map((s) => parseInt(s, 10)).filter((n) => !isNaN(n)).map((n) => n - 1);
      const rownum = idx + 1;
      // Birinchi sarlavha qatorini bir marta o'tkazib yuboramiz: vaqt ham, to'g'ri javob ham raqam emas
      const timeNum = parseInt(cell(6), 10);
      const looksHeader = (isNaN(timeNum) || timeNum <= 0) && !correctIdx.length;
      if (looksHeader && !headerSkipped && out.length === 0 && errors.length === 0) { headerSkipped = true; return; }
      if (!text) { errors.push({ row: rownum, msg: 'noText' }); return; }
      if (answers.length < 2) { errors.push({ row: rownum, msg: 'fewAnswers' }); return; }
      if (!correctIdx.length) { errors.push({ row: rownum, msg: 'noCorrect' }); return; }
      const valid = [...new Set(correctIdx.filter((n) => n >= 0 && n < answers.length))];
      if (!valid.length) { errors.push({ row: rownum, msg: 'badCorrect' }); return; }
      let time = parseInt(cell(6), 10);
      if (isNaN(time) || time <= 0) time = defaultTime;
      time = Math.min(300, Math.max(5, time));
      out.push({ type: 'quiz', text: text.slice(0, 300), options: answers.slice(0, 6), correct: valid.sort((a, b) => a - b), multi: valid.length > 1, time });
    });
    return { questions: out, errors };
  }

  // Shablon CSV (sarlavha + 3 namuna). headers — tilга qarab.
  function template(headers) {
    const h = headers || ['Savol raqami', 'Savol matni', 'Javob 1', 'Javob 2', 'Javob 3', 'Javob 4', 'Vaqt (soniya)', "To'g'ri javob raqami"];
    const rows = [
      h,
      ['1', 'Yer Quyosh atrofida necha kunda aylanadi?', '365', '30', '24', '12', '20', '1'],
      ['2', '2 + 2 = ?', '3', '4', '', '', '15', '2'],
      ['3', 'Quyidagilardan qaysilari sayyora?', 'Mars', 'Oy', 'Yer', 'Quyosh', '20', '1,3'],
    ];
    return '﻿' + toCsv(rows); // BOM — Excel UTF-8 ni to'g'ri ochadi
  }

  const api = { detectDelim, parse, toCsv, rowsToQuestions, template };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.QWCSV = api;
})(typeof window !== 'undefined' ? window : null);
