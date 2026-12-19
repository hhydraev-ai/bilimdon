/* Memlar: mashhur mem formatlari va iboralari (STONKS, BIG BRAIN, GOAT, "Kutilgan / Haqiqat",
   "Hech kim: / Men:", "This is fine", "Press F" ...) — rasmlar Microsoft Fluent Emoji (MIT), internetdagi
   mualliflik huquqi bilan himoyalangan mem suratlari ishlatilmaydi. Hammasi senzuradan o'tadigan, 18+ yo'q.
   MEMES.pick(kind, level, vars) -> HTML matni yoki null.
   kind: wrong | right | streak | comeback | classAll | classGood | classMid | classWeak | classBad | classNone | solo */
(function () {
  // Har bir mem: tag (mashhur ibora, tarjima qilinmaydi), panellar [{i: emoji, t: {uz, ru, en}}], qachon chiqishi
  const M = [
    // ---------- xato javob ----------
    { k: ['wrong'], p: [{ i: 'thinking-face', t: { uz: 'Men: bu oson-ku', ru: 'Я: это же легко', en: 'Me: this is easy' } }, { i: 'melting-face', t: { uz: 'Javob: ❌', ru: 'Ответ: ❌', en: 'The answer: ❌' } }] },
    { k: ['wrong'], p: [{ i: 'sunglasses-face', t: { uz: 'Kutilgan: 100 ball', ru: 'Ожидание: 100 баллов', en: 'Expectation: 100 points' } }, { i: 'potato', t: { uz: 'Haqiqat: 0', ru: 'Реальность: 0', en: 'Reality: 0' } }] },
    { k: ['wrong'], tag: 'NOT STONKS', p: [{ i: 'chart-down', t: { uz: 'Ballaringiz hozir', ru: 'Ваши баллы сейчас', en: 'Your points right now' } }] },
    { k: ['wrong', 'classBad'], tag: 'THIS IS FINE', p: [{ i: 'coffee', t: { uz: 'Hammasi joyida…', ru: 'Всё в порядке…', en: 'Everything is fine…' } }, { i: 'fire', t: { uz: '…bilimlar yonyapti', ru: '…знания горят', en: '…the knowledge is on fire' } }] },
    { k: ['wrong', 'classNone'], tag: 'PRESS F', p: [{ i: 'wilted-flower', t: { uz: 'Bu javob xotirasiga hurmat 🫡', ru: 'В память об этом ответе 🫡', en: 'To pay respects to this answer 🫡' } }] },
    { k: ['wrong'], tag: 'TASK FAILED SUCCESSFULLY', p: [{ i: 'collision', t: { uz: 'Xato — lekin ishonch bilan! 💪', ru: 'Ошибка — но уверенно! 💪', en: 'Wrong — but with confidence! 💪' } }] },
    { k: ['wrong'], tag: 'EMOTIONAL DAMAGE', p: [{ i: 'crying-face', t: { uz: '−1 savol, −100 asab', ru: '−1 вопрос, −100 нервов', en: '−1 question, −100 nerves' } }] },
    { k: ['wrong'], p: [{ i: 'brain', t: { uz: 'Miyya', ru: 'Мозг', en: 'Brain' } }, { i: 'low-battery', t: { uz: 'Zaryad: 1%', ru: 'Заряд: 1%', en: 'Battery: 1%' } }] },
    { k: ['wrong'], tag: 'SKILL ISSUE', p: [{ i: 'snail', t: { uz: 'Bilim yetishmovchiligi aniqlandi 🔎', ru: 'Обнаружен недостаток знаний 🔎', en: 'Knowledge shortage detected 🔎' } }] },
    { k: ['wrong'], p: [{ i: 'neutral-face', t: { uz: 'Hech kim:', ru: 'Никто:', en: 'Nobody:' } }, { i: 'clown-face', t: { uz: "Men: noto'g'ri javobni ishonch bilan bosaman", ru: 'Я: уверенно жму неправильный ответ', en: 'Me: confidently picking the wrong answer' } }] },
    { k: ['wrong'], p: [{ i: 'sunglasses-face', t: { uz: '5 daqiqa oldin: hammasini bilaman', ru: '5 минут назад: я всё знаю', en: '5 minutes ago: I know everything' } }, { i: 'upside-down-face', t: { uz: 'Hozir: 🙃', ru: 'Сейчас: 🙃', en: 'Now: 🙃' } }] },
    { k: ['wrong'], tag: 'BRUH', p: [{ i: 'rolling-eyes', t: { uz: 'Savol oddiy edi-ku…', ru: 'Вопрос же был простой…', en: 'The question was easy…' } }] },
    { k: ['wrong', 'classBad'], tag: 'LEFT THE CHAT', p: [{ i: 'ghost', t: { uz: 'Miyya chatni tark etdi 👻', ru: 'Мозг покинул чат 👻', en: 'The brain has left the chat 👻' } }] },
    { k: ['wrong'], tag: 'ERROR 404', p: [{ i: 'spiral-eyes', t: { uz: 'Bilim topilmadi', ru: 'Знания не найдены', en: 'Knowledge not found' } }] },
    { k: ['wrong'], tag: 'ZZZ', p: [{ i: 'sleeping-face', t: { uz: 'Miyya: keyinroq urinib ko\'ring 💤', ru: 'Мозг: попробуйте позже 💤', en: 'Brain: try again later 💤' } }] },
    { k: ['wrong'], p: [{ i: 'books', t: { uz: 'Darslik: men shu yerdaman', ru: 'Учебник: я здесь', en: 'Textbook: I am right here' } }, { i: 'peeking-face', t: { uz: 'Men: 🙈', ru: 'Я: 🙈', en: 'Me: 🙈' } }] },
    { k: ['wrong'], tag: 'LOADING…', p: [{ i: 'hourglass-done', t: { uz: 'Kalla yuklanmoqda… 3%', ru: 'Голова загружается… 3%', en: 'Head loading… 3%' } }] },
    { k: ['wrong'], p: [{ i: 'stethoscope', t: { uz: 'Shifokor: miyya faoliyati…', ru: 'Врач: активность мозга…', en: 'Doctor: brain activity…' } }, { i: 'chart-down', t: { uz: '…juda past 📉', ru: '…очень низкая 📉', en: '…very low 📉' } }] },
    // ---------- to'g'ri javob ----------
    { k: ['right'], tag: 'BIG BRAIN TIME', p: [{ i: 'brain', t: { uz: 'Kalla ishga tushdi 🧠', ru: 'Голова включилась 🧠', en: 'Brain activated 🧠' } }] },
    { k: ['right', 'classGood'], tag: 'STONKS', p: [{ i: 'chart-up', t: { uz: 'Ballar o\'smoqda 📈', ru: 'Баллы растут 📈', en: 'Points going up 📈' } }] },
    { k: ['right'], tag: 'WELL, ACTUALLY ☝️', p: [{ i: 'nerd-face', t: { uz: 'Aslida… men buni bilardim 🤓', ru: 'Вообще-то… я это знал 🤓', en: 'Well, actually… I knew that 🤓' } }] },
    { k: ['right', 'classAll'], tag: 'SHEESH', p: [{ i: 'star-struck', t: { uz: 'Mana bu javob! 🔥', ru: 'Вот это ответ! 🔥', en: 'Now that\'s an answer! 🔥' } }] },
    { k: ['right', 'classGood'], tag: 'DEAL WITH IT', p: [{ i: 'sunglasses-face', t: { uz: "To'g'ri. Odatdagidek. 😎", ru: 'Верно. Как обычно. 😎', en: 'Correct. As usual. 😎' } }] },
    { k: ['right'], tag: 'ELEMENTAR, UOTSON', p: [{ i: 'face-with-monocle', t: { uz: 'Oddiy mantiq 🧐', ru: 'Элементарная логика 🧐', en: 'Simple logic 🧐' } }] },
    { k: ['right', 'classAll'], tag: '100', p: [{ i: 'hundred', t: { uz: 'Mukammal!', ru: 'Идеально!', en: 'Perfect!' } }] },
    { k: ['right'], tag: 'MISSION ACCOMPLISHED', p: [{ i: 'saluting-face', t: { uz: 'Vazifa bajarildi 🫡', ru: 'Задание выполнено 🫡', en: 'Mission accomplished 🫡' } }] },
    { k: ['right'], p: [{ i: 'neutral-face', t: { uz: 'Savol: qiyin', ru: 'Вопрос: сложный', en: 'Question: hard' } }, { i: 'sunglasses-face', t: { uz: 'Men: oson 😎', ru: 'Я: легко 😎', en: 'Me: easy 😎' } }] },
    { k: ['right'], p: [{ i: 'anatomical-heart', t: { uz: 'Yurak: tez urdi', ru: 'Сердце: стучало', en: 'Heart: racing' } }, { i: 'check-mark-button', t: { uz: "Javob: to'g'ri ✅", ru: 'Ответ: верно ✅', en: 'Answer: correct ✅' } }] },
    // ---------- ketma-ket to'g'ri ----------
    { k: ['streak', 'solo'], tag: 'GOAT', p: [{ i: 'goat', t: { uz: 'Bugungi GOAT — {name} 🐐', ru: 'GOAT сегодня — {name} 🐐', en: "Today's GOAT — {name} 🐐" } }] },
    { k: ['streak'], tag: 'ON FIRE', p: [{ i: 'fire', t: { uz: 'Ketma-ket to\'g\'ri — yonib ketyapsiz', ru: 'Серия верных — вы в огне', en: 'A correct streak — you\'re on fire' } }] },
    { k: ['streak', 'classAll'], tag: 'MIND BLOWN', p: [{ i: 'exploding-head', t: { uz: 'Savollar hayratda 🤯', ru: 'Вопросы в шоке 🤯', en: 'The questions are shocked 🤯' } }] },
    { k: ['streak'], tag: 'TO THE MOON', p: [{ i: 'rocket', t: { uz: 'Ballar oyga uchmoqda 🚀', ru: 'Баллы летят на Луну 🚀', en: 'Points flying to the moon 🚀' } }] },
    { k: ['streak'], p: [{ i: 'robot', t: { uz: 'Sinfdoshlar: u robotmi?', ru: 'Одноклассники: это робот?', en: 'Classmates: is that a robot?' } }, { i: 'nerd-face', t: { uz: "Men: yo'q, shunchaki o'qiganman 🤓", ru: 'Я: нет, просто учил 🤓', en: 'Me: no, I just studied 🤓' } }] },
    // ---------- xatolardan keyin qaytish ----------
    { k: ['comeback'], tag: "WE'RE SO BACK", p: [{ i: 'partying-face', t: { uz: 'Kalla qaytib keldi!', ru: 'Голова вернулась!', en: 'The brain is back!' } }] },
    { k: ['comeback'], tag: 'FINALLY', p: [{ i: 'holding-tears', t: { uz: 'Nihoyat! 🥹', ru: 'Наконец-то! 🥹', en: 'Finally! 🥹' } }] },
    { k: ['comeback'], p: [{ i: 'low-battery', t: { uz: 'Oldin: 1%', ru: 'Раньше: 1%', en: 'Before: 1%' } }, { i: 'battery', t: { uz: 'Hozir: 100% 🔋', ru: 'Сейчас: 100% 🔋', en: 'Now: 100% 🔋' } }] },
    { k: ['comeback'], p: [{ i: 'crying-face', t: { uz: 'Men 3 xatodan keyin', ru: 'Я после 3 ошибок', en: 'Me after 3 mistakes' } }, { i: 'sunglasses-face', t: { uz: "Men to'g'ri javobdan keyin 😎", ru: 'Я после верного ответа 😎', en: 'Me after a right answer 😎' } }] },
    // ---------- butun sinf (katta ekran) ----------
    { k: ['classAll'], tag: 'SINF = DAHO', p: [{ i: 'partying-face', t: { uz: "Hamma to'g'ri topdi! 🎉", ru: 'Все ответили верно! 🎉', en: 'Everyone got it right! 🎉' } }] },
    { k: ['classAll'], p: [{ i: 'neutral-face', t: { uz: 'Domla: qiyin savol beraman', ru: 'Учитель: дам сложный вопрос', en: 'Teacher: I\'ll give a hard one' } }, { i: 'sunglasses-face', t: { uz: 'Sinf: 😎', ru: 'Класс: 😎', en: 'Class: 😎' } }] },
    { k: ['classGood'], tag: 'BIG BRAIN CLASS', p: [{ i: 'brain', t: { uz: 'Kallalar ishlayapti 🧠🧠🧠', ru: 'Головы работают 🧠🧠🧠', en: 'Brains are working 🧠🧠🧠' } }] },
    { k: ['classMid'], tag: '50 / 50', p: [{ i: 'game-die', t: { uz: 'Yarim sinf bildi, yarmi taxmin qildi', ru: 'Половина знала, половина угадывала', en: 'Half knew, half guessed' } }] },
    { k: ['classMid'], p: [{ i: 'thinking-face', t: { uz: 'Sinfning yarmi: 🤔', ru: 'Половина класса: 🤔', en: 'Half the class: 🤔' } }, { i: 'sunglasses-face', t: { uz: 'Qolgan yarmi: 😎', ru: 'Другая половина: 😎', en: 'The other half: 😎' } }] },
    { k: ['classWeak'], tag: 'NOT STONKS', p: [{ i: 'chart-down', t: { uz: 'Sinf natijasi 📉', ru: 'Результат класса 📉', en: 'Class result 📉' } }] },
    { k: ['classWeak', 'classBad'], p: [{ i: 'face-with-monocle', t: { uz: "Domla: buni o'tgan darsda aytgandim", ru: 'Учитель: я говорил это на прошлом уроке', en: 'Teacher: I said this last lesson' } }, { i: 'grimacing-face', t: { uz: 'Sinf: 😬', ru: 'Класс: 😬', en: 'Class: 😬' } }] },
    { k: ['classBad', 'classNone'], tag: 'GAME OVER', p: [{ i: 'skull', t: { uz: 'Savol: 1 — Sinf: 0', ru: 'Вопрос: 1 — Класс: 0', en: 'Question: 1 — Class: 0' } }] },
    { k: ['classNone'], p: [{ i: 'wastebasket', t: { uz: "0 ta to'g'ri javob", ru: '0 верных ответов', en: '0 correct answers' } }, { i: 'scream-face', t: { uz: 'Domla: 😱', ru: 'Учитель: 😱', en: 'Teacher: 😱' } }] },
    { k: ['classMid'], tag: 'HMM…', p: [{ i: 'face-with-monocle', t: { uz: 'Domla qoshini ko\'tardi 🤨', ru: 'Учитель поднял бровь 🤨', en: 'The teacher raised an eyebrow 🤨' } }] },
    { k: ['classMid'], p: [{ i: 'brain', t: { uz: 'Sinf miyyasi', ru: 'Мозг класса', en: 'The class brain' } }, { i: 'battery', t: { uz: 'Zaryad: 50% 🔋', ru: 'Заряд: 50% 🔋', en: 'Battery: 50% 🔋' } }] },
    { k: ['classWeak'], tag: 'LOADING…', p: [{ i: 'hourglass-done', t: { uz: 'Sinf kallalari yuklanmoqda… 25%', ru: 'Головы класса загружаются… 25%', en: 'Class brains loading… 25%' } }] },
    { k: ['classWeak'], p: [{ i: 'sunglasses-face', t: { uz: 'Kutilgan: hamma biladi', ru: 'Ожидание: все знают', en: 'Expectation: everyone knows' } }, { i: 'potato', t: { uz: 'Haqiqat: 🥔', ru: 'Реальность: 🥔', en: 'Reality: 🥔' } }] },
    { k: ['classGood'], tag: 'ON FIRE', p: [{ i: 'fire', t: { uz: 'Sinf qizib ketdi 🔥', ru: 'Класс разогрелся 🔥', en: 'The class is heating up 🔥' } }] },
    { k: ['classNone'], tag: 'ERROR 404', p: [{ i: 'spiral-eyes', t: { uz: 'Sinf bilimi topilmadi', ru: 'Знания класса не найдены', en: 'Class knowledge not found' } }] },
    { k: ['solo'], tag: 'LONE HERO', p: [{ i: 'saluting-face', t: { uz: '{name} sinfni qutqardi 🫡', ru: '{name} спас(ла) класс 🫡', en: '{name} saved the class 🫡' } }] },
  ];
  const POSITIVE = new Set(['right', 'streak', 'comeback', 'classAll', 'classGood', 'solo']);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const lang = () => (window.I18N && ['uz', 'ru', 'en'].includes(window.I18N.lang) ? window.I18N.lang : 'uz');

  function pick(kind, level, vars) {
    if (!level || level === 'off') return null;
    if (level === 'soft' && !POSITIVE.has(kind)) return null; // yumshoq rejimda faqat ijobiy memlar
    const pool = M.filter((m) => m.k.includes(kind));
    if (!pool.length || !window.QUIPS) return null;
    const m = window.QUIPS.bagPick(`meme.${kind}`, pool);
    const L = lang();
    const text = (t) => esc(String(t[L] || t.uz).replace(/\{(\w+)\}/g, (x, k) => (vars && vars[k] !== undefined ? vars[k] : '')));
    const icon = (slug) => (window.ART ? window.ART.icon(slug, 96) : '');
    const panels = m.p.map((p) => `<div class="meme-panel"><div class="meme-pic">${icon(p.i)}</div><p>${text(p.t)}</p></div>`).join('');
    return `<figure class="meme meme-${m.p.length > 1 ? 'duo' : 'single'}" aria-label="mem">${m.tag ? `<div class="meme-tag">${esc(m.tag)}</div>` : ''}<div class="meme-body">${panels}</div></figure>`;
  }

  window.MEMES = { pick, _data: M };
})();
