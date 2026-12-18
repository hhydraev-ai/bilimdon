/* Hazil gaplar: ketma-ket xato va to'g'ri javoblar soniga qarab telefonda, sinf natijasiga qarab katta ekranda.
   Ikki daraja: "spicy" (achchiq) va "soft" (yumshoq). Har bir holatda 4+ variant bor;
   bir xil gap ketma-ket chiqmasligi uchun har bir ro'yxat "xalta"dan navbat bilan olinadi. */
(function () {
  const Q = {
    uz: {
      spicy: {
        wrong: [
          ["Bo'ladi-bo'ladi, bu isinish edi.", "Birinchi xato — bepul. Keyingilari pullik 😏", "Hm… bunisi hisob emas, mashq edi.", "Xato qilmagan — hech narsa qilmagan."],
          ["Yana? Ko'zoynakni taqib oling 🤓", "Ikkinchi marta! Bu endi tasodif emas…", "Savolni o'qidingizmi o'zi? 👀", "Ikki marta ketma-ket… Shubhalanyapman 🤨"],
          ["Kalla bormi, kalla?! 🧠", "Kalla bormi o'zi? Bir tekshirib ko'ring 🤔", "Uch marta! Kalla qayerda, kalla?!", "Kallani ishga solish vaqti keldi! 🔧"],
          ["Miyya bormi, miyya?! 🧠❓", "Miyya bormi o'zi, yo uyda qoldimi? 🏠", "Miyyani yoqing, u o'chiq turibdi! 🔌", "To'rtinchi! Miyya, qaytib kel! 📢"],
          ["Miyyani uyda unutib kelibsiz shekilli 🧠❌", "Miyya ta'tilga chiqibdi, xabar bermasdan 🏖", "Beshta! Endi bu iste'dod 🎭", "Kallangizda «yuklanmoqda…» yozuvi turibdi ⏳"],
          ["Bu savolni mening kalkulyatorim ham topardi 🧮", "Tanga tashlasangiz ham yaxshiroq bo'lardi 🪙", "Taxmin qilishni ham eplay olmayapsizmi? 🎯", "Miyya: «Abonent vaqtincha mavjud emas» 📵"],
          ["Domlaga ayting, sizga alohida test tuzsin — bo'sh varaq bilan 📄", "Ilm sizdan qochib yuribdi 🏃", "Bu darajada xato qilish uchun ham bilim kerak!", "Kitob sizni ko'rsa, yopilib qoladi 📕"],
          ["Rekord! Bunaqa ketma-ketlikni hali ko'rmagandim 🏆", "Telefonni yonidagiga bering, u topadi 📱", "Endi siz xato qilmayapsiz — xato sizni qilyapti.", "Bu yerda kalla ham, miyya ham yo'q. Faqat ishonch bor 😅", "Siz «xatolar ustasi» unvoniga yaqinlashdingiz 🎖", "Hatto Google ham bu yerda yordam berolmaydi 🔍", "Bilim sizni izlayapti, siz esa yashirinyapsiz 🙈", "Qolgan bitta yo'l — to'g'ri javob. Sinab ko'ring!"],
        ],
        right: [
          ["Ana! Kalla ishlayapti 🧠✅", "To'g'ri! Bugun miyya uyg'oq ☀️", "Barakalla, birinchi g'alaba!", "Topdingiz! Domla mamnun 🙂"],
          ["Ikkita ketma-ket! Tasodif emas 😎", "Miyya qizib kelyapti 🔥", "Ikki — bu omad emas, bilim!", "Davom eting, yaxshi ketyapti!"],
          ["Uchta! Kalla — kalla-da! 🧠", "Isinib oldingiz 🔥🔥", "Uchtasi ham to'g'ri — gap yo'q!", "Miyya turbo rejimda 🚀"],
          ["To'rtta! Kim sizga bunaqa o'rgatdi? 😏", "Miyya-ku, miyya! 🧠✨", "Savollar sizdan qochib qolyapti 🏃", "Sizni to'xtatib bo'lmaydi!"],
          ["Beshta! Domla, bu yerda daho bor 🎓", "Miyya: «Yana bering!» 💪", "Kitobni yod olgansiz shekilli 📖", "Bu kalla emas — kompyuter 💻"],
          ["Oltita! Shpargalka qayerda? 🔍😏", "Ibn Sino sizdan faxrlanardi 🩺", "Bu darajada bilish taqiqlanishi kerak 🚨", "Miyya: «Juda oson-ku» 😴"],
          ["Yettita! Siz savolga emas, savol sizga javob beryapti 🎓", "Sinf, qarang — bu professor!", "Domla o'rnini bo'shatib qo'ysinmi? 😏", "Miyya 200% quvvatda 🔋🔋"],
          ["Afsona! Bu ketma-ketlik tarixga kiradi 🏆", "To'xtatib bo'lmaydi! 🚀", "Savollar sizdan arz qilib ketdi 😅", "Bu yerda kalla emas — butun bir kutubxona 📚", "Biz sizga yetolmayapmiz! 🏃💨", "Siz bilan o'ynash adolatsiz-ku! 😤", "Miyya — oltin, kalla — olmos 💎", "Domla, bunga alohida baho kerak! 🏅"],
        ],
        comeback: ["Voy-bo', kalla bor ekan-ku! 🎉", "Miyya yuklandi ✅ 100%", "Tirildi! 🧠⚡", "Ana endi gap boshqa! Kalla joyiga keldi."],
        comebackBig: ["Mo''jiza! Tibbiyot bunday holatni tushuntirolmaydi 🩺", "Miyya ta'tildan qaytdi! Xush kelibsiz 🧳", "Shuncha xatodan keyin to'g'ri javob — qahramonlik!", "Kutganmidik? Yo'q. Lekin xursandmiz! 🙌"],
        titles: [
          { title: 'Professor', lines: ['Sizga savol emas, kafedra kerak 🎓', 'Bugun savollar sizdan qo\'rqib turdi.', 'Xatosiz! Kalla — oltin, miyya — brilliant 💎', 'Domla o\'rnini bo\'shatib qo\'ysinmi? 😏'] },
          { title: 'Kalla', lines: ['Kalla bor, ozgina chang bosgan.', 'Deyarli mukammal. Deyarli 😉', 'Bir-ikki xato — bu shunchaki kamtarlik.', 'Miyya ishladi, faqat bir-ikki marta esnadi 🥱'] },
          { title: 'Yarim kalla', lines: ['Yarmi ishladi, yarmi dam oldi.', 'Kallaning yarmi darsda, yarmi tushlikda edi 🍲', 'Yomon emas, lekin domla xursand emas 🙂', 'Miyya 50% quvvatda ishladi 🔋'] },
          { title: "Bo'sh kalla", lines: ["Shamol o'tsa hushtak chaladi 🌬", 'Kallada aks-sado yuribdi… 📢', "Bugun miyya «parvoz rejimi»da edi ✈️", 'Kitobni ochib ko\'rish vaqti keldi 📚'] },
          { title: "Miyya ta'tilda", lines: ['Qaytib kelganda xabar beramiz 🏖', "Miyya: «Bandman, keyinroq qo'ng'iroq qiling» 📵", 'Bugun hatto omad ham sizni tashlab ketdi 🍀', 'Keyingi safar miyyani ham olib keling, iltimos 🧠🙏'] },
        ],
        classBad: ['Sinf, kalla bormi, kalla?! 🧠', 'Butun sinf miyya ta\'tilga chiqibdi 🏖', 'Domla, bular bilan ishlash uchun sizga medal kerak 🏅', 'Hisob: savol 1 — sinf 0 ⚽'],
        classAll: ['Bugun hamma kallasini olib kelibdi! 🧠', 'Butun sinf — bitta miya!', 'Hammasi to\'g\'ri! Sinf dahshat 🔥', 'Savol yutqazdi, sinf yutdi! 🏆'],
        classSolo: ['{name} — bugungi yolg\'iz qahramon! 🦸', 'Butun sinfdan faqat {name} kallasini ishlatdi 🧠', '{name}, sinfni qutqarib qoldingiz!', 'Rahmat {name}, sinf sharafini saqladingiz 🏅'],
      },
      soft: {
        wrong: [
          ['Hech gap emas, keyingisi sizniki!', "Xato — o'rganishning bir qismi.", "Yiqilmagan chavandoz bo'lmas.", 'Bu safar emas, lekin yaqin edingiz!'],
          ['Ikki marta? Diqqatni jamlang — uddalaysiz!', "Shoshilmang, savolni yana bir o'qing.", 'Sabr tagi — sariq oltin.', 'Har bir xato — bitta yangi bilim.'],
          ['Taslim bo\'lmang — keyingi savol sizni kutyapti!', "Qiyin kun, lekin bo'sh kelmang 💪", 'Ilm — ignada quduq qazish. Davom eting!', 'Eng yaxshi javob hali oldinda.'],
        ],
        right: [
          ["To'g'ri! Barakalla 👏", "Zo'r!", 'Ajoyib javob!', 'Mana shunday!'],
          ["Ikkita ketma-ket — yaxshi!", 'Davom eting!', "Zo'r ketyapsiz!", 'Yaxshi ritm!'],
          ["Ketma-ket to'g'ri — ajoyib! 🔥", "Siz bugun zo'rsiz!", 'Bilim — kuch! 💪', "To'xtamang!"],
        ],
        comeback: ['Ana! Bilardim, uddalaysiz 🎉', "Zo'r qaytish!", 'Mana bu boshqa gap!', 'Qaytdingiz — barakalla!'],
        comebackBig: ['Ajoyib qaytish! 🎉', 'Sabr qildingiz — natija keldi!', 'Mana shunday! Davom eting 💪', 'Barakalla, taslim bo\'lmadingiz!'],
        titles: [
          { title: 'Bilimdon', lines: ['Bitta ham xato yo\'q — barakalla!', 'Mukammal natija! 🎓', 'Bugun siz eng yaxshisiz.', 'Ajoyib tayyorgarlik!'] },
          { title: "A'lochi", lines: ['Deyarli mukammal!', 'Juda yaxshi natija 👏', 'Ozgina qoldi — keyingi safar xatosiz!', "Zo'r ish!"] },
          { title: 'Izlanuvchan', lines: ['Yaxshi harakat, davom eting!', "Mavzuni yana bir takrorlasangiz — a'lo bo'ladi.", "Yarim yo'ldasiz — yaxshi!", 'Har bir xato — keyingi safar uchun dars.'] },
          { title: 'Harakatchan', lines: ["Qiyin bo'ldi, lekin oxirigacha qoldingiz.", 'Mavzuni qaytarish vaqti 📚', 'Sabr tagi — sariq oltin.', "Keyingi o'yinda albatta yaxshiroq bo'ladi!"] },
          { title: "Yo'l boshida", lines: ["Har bir usta bir vaqtlar boshlovchi bo'lgan.", 'Bugun boshlanish — ertaga natija!', "Taslim bo'lmang, bilim keladi 💪", 'Ilm — ignada quduq qazish.'] },
        ],
        classBad: ["Bu savol hammaga qiyin bo'ldi — keling, tushuntiramiz.", 'Qiyin savol! Muhokama qilamiz 🤔', "Ko'pchilik adashdi — demak bu mavzu muhim.", 'Bu savolni birga tahlil qilaylik.'],
        classAll: ["Hammasi to'g'ri! Barakalla 🎉", 'Butun sinf — bitta jamoa!', 'Ajoyib! Hamma bildi.', "Zo'r natija, sinf! 👏"],
        classSolo: ["{name} — yagona to'g'ri javob! 👏", 'Barakalla, {name}!', '{name} bu safar hammadan oldinda!', '{name} sinfni qutqardi!'],
      },
    },
    ru: {
      spicy: {
        wrong: [
          ['Ладно-ладно, это была разминка.', 'Первая ошибка — бесплатно. Дальше платно 😏', 'Хм… это не считается, это тренировка.', 'Не ошибается тот, кто ничего не делает.'],
          ['Опять? Наденьте очки 🤓', 'Второй раз! Это уже не случайность…', 'Вы вообще читали вопрос? 👀', 'Два раза подряд… Подозрительно 🤨'],
          ['Голова есть, голова?! 🧠', 'Голова вообще на месте? Проверьте 🤔', 'Третий раз! Где голова, где?!', 'Пора включать голову! 🔧'],
          ['Мозги есть, мозги?! 🧠❓', 'Мозги с собой или дома остались? 🏠', 'Включите мозг, он выключен! 🔌', 'Четвёртая! Мозг, вернись! 📢'],
          ['Кажется, мозг забыли дома 🧠❌', 'Мозг ушёл в отпуск, не предупредив 🏖', 'Пять! Это уже талант 🎭', 'В голове надпись «загрузка…» ⏳'],
          ['Даже мой калькулятор бы угадал 🧮', 'Подбросили бы монетку — было бы лучше 🪙', 'Даже угадать не получается? 🎯', 'Мозг: «Абонент временно недоступен» 📵'],
          ['Попросите учителя сделать вам отдельный тест — на пустом листе 📄', 'Знания от вас убегают 🏃', 'Чтобы так ошибаться, тоже нужны знания!', 'Учебник при виде вас захлопывается 📕'],
          ['Рекорд! Такой серии я ещё не видел 🏆', 'Отдайте телефон соседу, он угадает 📱', 'Теперь не вы ошибаетесь — ошибка ошибается вами.', 'Ни головы, ни мозгов. Только уверенность 😅', 'Вы близки к званию «мастер ошибок» 🎖', 'Тут даже Google не поможет 🔍', 'Знания ищут вас, а вы прячетесь 🙈', 'Остался один путь — правильный ответ. Попробуйте!'],
        ],
        right: [
          ['Вот! Голова работает 🧠✅', 'Верно! Сегодня мозг проснулся ☀️', 'Браво, первая победа!', 'Угадали! Учитель доволен 🙂'],
          ['Два подряд! Не случайность 😎', 'Мозг разогревается 🔥', 'Два — это не удача, это знания!', 'Продолжайте, хорошо идёт!'],
          ['Три! Вот это голова! 🧠', 'Разогрелись 🔥🔥', 'Все три верно — без вопросов!', 'Мозг в турбо-режиме 🚀'],
          ['Четыре! Кто вас так научил? 😏', 'Вот это мозг! 🧠✨', 'Вопросы от вас убегают 🏃', 'Вас не остановить!'],
          ['Пять! Учитель, тут гений 🎓', 'Мозг: «Давайте ещё!» 💪', 'Похоже, учебник выучен наизусть 📖', 'Это не голова — это компьютер 💻'],
          ['Шесть! Где шпаргалка? 🔍😏', 'Ибн Сина гордился бы вами 🩺', 'Так знать должно быть запрещено 🚨', 'Мозг: «Слишком легко» 😴'],
          ['Семь! Это уже вопросы отвечают вам 🎓', 'Класс, смотрите — профессор!', 'Учителю освободить место? 😏', 'Мозг на 200% 🔋🔋'],
          ['Легенда! Эта серия войдёт в историю 🏆', 'Не остановить! 🚀', 'Вопросы пошли на вас жаловаться 😅', 'Это не голова — целая библиотека 📚', 'Мы за вами не успеваем! 🏃💨', 'Играть с вами нечестно! 😤', 'Мозг — золото, голова — бриллиант 💎', 'Учитель, тут нужна отдельная оценка! 🏅'],
        ],
        comeback: ['Ого, голова-то есть! 🎉', 'Мозг загружен ✅ 100%', 'Ожил! 🧠⚡', 'Вот это другое дело! Голова на месте.'],
        comebackBig: ['Чудо! Медицина такого не объяснит 🩺', 'Мозг вернулся из отпуска! С возвращением 🧳', 'Правильный ответ после стольких ошибок — героизм!', 'Ждали? Нет. Но рады! 🙌'],
        titles: [
          { title: 'Профессор', lines: ['Вам не вопросы нужны, а кафедра 🎓', 'Сегодня вопросы вас боялись.', 'Без ошибок! Голова — золото, мозг — бриллиант 💎', 'Учителю освободить место? 😏'] },
          { title: 'Голова', lines: ['Голова есть, немного запылилась.', 'Почти идеально. Почти 😉', 'Пара ошибок — это просто скромность.', 'Мозг работал, лишь пару раз зевнул 🥱'] },
          { title: 'Полголовы', lines: ['Половина работала, половина отдыхала.', 'Полголовы на уроке, полголовы на обеде 🍲', 'Неплохо, но учитель не в восторге 🙂', 'Мозг работал на 50% 🔋'] },
          { title: 'Пустая голова', lines: ['Ветер дует — свистит 🌬', 'В голове эхо… 📢', 'Сегодня мозг был в «режиме полёта» ✈️', 'Пора открыть учебник 📚'] },
          { title: 'Мозг в отпуске', lines: ['Сообщим, когда вернётся 🏖', 'Мозг: «Занят, перезвоните позже» 📵', 'Сегодня даже удача от вас ушла 🍀', 'В следующий раз возьмите мозг с собой 🧠🙏'] },
        ],
        classBad: ['Класс, голова есть, голова?! 🧠', 'Весь класс ушёл в мозговой отпуск 🏖', 'Учителю за работу с вами нужна медаль 🏅', 'Счёт: вопрос 1 — класс 0 ⚽'],
        classAll: ['Сегодня все взяли голову с собой! 🧠', 'Весь класс — один мозг!', 'Всё верно! Класс — огонь 🔥', 'Вопрос проиграл, класс выиграл! 🏆'],
        classSolo: ['{name} — сегодняшний одинокий герой! 🦸', 'Из всего класса только {name} включил(а) голову 🧠', '{name}, вы спасли класс!', 'Спасибо, {name}, честь класса спасена 🏅'],
      },
      soft: {
        wrong: [
          ['Ничего, следующий ваш!', 'Ошибка — часть учёбы.', 'Кто не падал, тот не ездил.', 'Не в этот раз, но было близко!'],
          ['Два раза? Соберитесь — у вас получится!', 'Не спешите, перечитайте вопрос.', 'Терпение и труд всё перетрут.', 'Каждая ошибка — новое знание.'],
          ['Не сдавайтесь — следующий вопрос ждёт!', 'Трудный день, но не опускайте руки 💪', 'Учёба — это путь. Продолжайте!', 'Лучший ответ ещё впереди.'],
        ],
        right: [
          ['Верно! Браво 👏', 'Отлично!', 'Прекрасный ответ!', 'Вот так!'],
          ['Два подряд — хорошо!', 'Продолжайте!', 'Отлично идёте!', 'Хороший ритм!'],
          ['Серия верных — супер! 🔥', 'Вы сегодня молодец!', 'Знание — сила! 💪', 'Не останавливайтесь!'],
        ],
        comeback: ['Вот! Я знал, что получится 🎉', 'Отличное возвращение!', 'Вот это другое дело!', 'Вернулись — молодец!'],
        comebackBig: ['Прекрасное возвращение! 🎉', 'Терпение принесло результат!', 'Вот так! Продолжайте 💪', 'Молодец, не сдались!'],
        titles: [
          { title: 'Знаток', lines: ['Ни одной ошибки — браво!', 'Идеальный результат! 🎓', 'Сегодня вы лучший.', 'Отличная подготовка!'] },
          { title: 'Отличник', lines: ['Почти идеально!', 'Очень хороший результат 👏', 'Чуть-чуть — и без ошибок!', 'Отличная работа!'] },
          { title: 'Исследователь', lines: ['Хорошая попытка, продолжайте!', 'Повторите тему — будет отлично.', 'Вы на полпути — хорошо!', 'Каждая ошибка — урок на будущее.'] },
          { title: 'Старательный', lines: ['Было трудно, но вы дошли до конца.', 'Пора повторить тему 📚', 'Терпение и труд всё перетрут.', 'В следующей игре обязательно лучше!'] },
          { title: 'В начале пути', lines: ['Каждый мастер когда-то был новичком.', 'Сегодня начало — завтра результат!', 'Не сдавайтесь, знания придут 💪', 'Учёба — это путь.'] },
        ],
        classBad: ['Вопрос оказался трудным — давайте разберём.', 'Трудный вопрос! Обсудим 🤔', 'Многие ошиблись — значит, тема важная.', 'Давайте разберём этот вопрос вместе.'],
        classAll: ['Всё верно! Браво 🎉', 'Весь класс — одна команда!', 'Отлично! Все знали.', 'Прекрасный результат, класс! 👏'],
        classSolo: ['{name} — единственный верный ответ! 👏', 'Браво, {name}!', '{name} в этот раз впереди всех!', '{name} спас(ла) класс!'],
      },
    },
    en: {
      spicy: {
        wrong: [
          ['Fine, fine — that was a warm-up.', 'First mistake is free. The rest cost extra 😏', "Hmm… that one doesn't count, it was practice.", 'Only people who do nothing make no mistakes.'],
          ['Again? Put your glasses on 🤓', "Twice! That's no accident anymore…", 'Did you even read the question? 👀', 'Two in a row… Suspicious 🤨'],
          ['Hello? Anybody home up there?! 🧠', 'Is your head even switched on? Check it 🤔', 'Three! Where is your head?!', 'Time to use your head! 🔧'],
          ['Got a brain? A brain?! 🧠❓', 'Did the brain come along, or stay home? 🏠', "Switch your brain on, it's off! 🔌", 'Four! Brain, come back! 📢'],
          ['Looks like you left your brain at home 🧠❌', 'Your brain went on holiday without telling you 🏖', "Five! Now that's a talent 🎭", 'Your head says “loading…” ⏳'],
          ['Even my calculator would get this 🧮', 'Flipping a coin would do better 🪙', "Can't even guess right? 🎯", 'Brain: “The number you dialled is unavailable” 📵'],
          ['Ask your teacher for a special test — a blank page 📄', 'Knowledge is running away from you 🏃', 'Getting this many wrong takes skill too!', 'Textbooks slam shut when they see you 📕'],
          ["Record! I've never seen a streak like this 🏆", 'Hand your phone to your neighbour 📱', "You're not making mistakes — the mistakes are making you.", 'No head, no brain. Just confidence 😅', "You're close to the title “Master of Mistakes” 🎖", "Even Google can't help here 🔍", 'Knowledge is looking for you, and you keep hiding 🙈', 'Only one way left — the right answer. Try it!'],
        ],
        right: [
          ['There it is! The head works 🧠✅', 'Correct! The brain woke up today ☀️', 'Bravo, first win!', 'Got it! The teacher approves 🙂'],
          ['Two in a row! Not luck 😎', 'The brain is warming up 🔥', "Two isn't luck — it's knowledge!", 'Keep going, looking good!'],
          ["Three! Now that's a head! 🧠", "You're on fire 🔥🔥", 'All three right — no doubt!', 'Brain in turbo mode 🚀'],
          ['Four! Who taught you this? 😏', 'What a brain! 🧠✨', 'The questions are running from you 🏃', "You can't be stopped!"],
          ["Five! Teacher, there's a genius here 🎓", 'Brain: “More, please!” 💪', 'Looks like you memorised the textbook 📖', "That's not a head — that's a computer 💻"],
          ['Six! Where is the cheat sheet? 🔍😏', 'Ibn Sina would be proud 🩺', 'Knowing this much should be illegal 🚨', 'Brain: “Too easy” 😴'],
          ["Seven! The questions are answering to you now 🎓", "Class, look — it's a professor!", 'Should the teacher step aside? 😏', 'Brain at 200% 🔋🔋'],
          ['Legend! This streak goes down in history 🏆', 'Unstoppable! 🚀', 'The questions filed a complaint about you 😅', "That's not a head — it's a whole library 📚", "We can't keep up with you! 🏃💨", 'Playing against you is unfair! 😤', 'Golden brain, diamond head 💎', 'Teacher, this deserves a separate grade! 🏅'],
        ],
        comeback: ['Whoa, there IS a brain in there! 🎉', 'Brain loaded ✅ 100%', "It's alive! 🧠⚡", "Now we're talking! The head is back."],
        comebackBig: ["A miracle! Medicine can't explain this 🩺", 'The brain is back from holiday! Welcome 🧳', 'A right answer after all that — heroic!', 'Did we expect it? No. Are we glad? Yes! 🙌'],
        titles: [
          { title: 'Professor', lines: ["You don't need questions, you need a department 🎓", 'Today the questions were scared of you.', 'No mistakes! A golden head, a diamond brain 💎', 'Should the teacher step aside? 😏'] },
          { title: 'Big Brain', lines: ['The brain is there, just a bit dusty.', 'Almost perfect. Almost 😉', 'A mistake or two is just modesty.', 'The brain worked, it only yawned a couple of times 🥱'] },
          { title: 'Half a Brain', lines: ['Half of it worked, half of it rested.', 'Half the head in class, half at lunch 🍲', "Not bad, but the teacher isn't thrilled 🙂", 'Brain running at 50% 🔋'] },
          { title: 'Empty Head', lines: ['The wind whistles straight through 🌬', "There's an echo in there… 📢", 'The brain was in airplane mode today ✈️', 'Time to open the textbook 📚'] },
          { title: 'Brain on Holiday', lines: ["We'll let you know when it's back 🏖", 'Brain: “Busy, call back later” 📵', 'Even luck left you today 🍀', 'Next time, please bring the brain 🧠🙏'] },
        ],
        classBad: ['Class, anybody home?! 🧠', 'The whole class went on brain holiday 🏖', 'Teacher, you deserve a medal for this class 🏅', 'Score: question 1 — class 0 ⚽'],
        classAll: ['Everyone brought their brain today! 🧠', 'The whole class — one brain!', 'All correct! This class is on fire 🔥', 'The question lost, the class won! 🏆'],
        classSolo: ["{name} — today's lone hero! 🦸", 'Out of the whole class, only {name} used their head 🧠', '{name}, you saved the class!', "Thanks, {name}, the class's honour is saved 🏅"],
      },
      soft: {
        wrong: [
          ['No worries, the next one is yours!', 'Mistakes are part of learning.', 'Every rider falls at least once.', 'Not this time, but close!'],
          ["Twice? Focus — you've got this!", "Don't rush, read the question again.", 'Patience pays off.', 'Every mistake is something new learned.'],
          ["Don't give up — the next question is waiting!", 'A tough day, but keep going 💪', 'Learning is a journey. Carry on!', 'Your best answer is still ahead.'],
        ],
        right: [
          ['Correct! Bravo 👏', 'Great!', 'Excellent answer!', "That's it!"],
          ['Two in a row — nice!', 'Keep going!', "You're doing great!", 'Good rhythm!'],
          ['A correct streak — superb! 🔥', "You're great today!", 'Knowledge is power! 💪', "Don't stop!"],
        ],
        comeback: ['There it is! I knew you could 🎉', 'Great comeback!', "Now that's more like it!", "You're back — well done!"],
        comebackBig: ['Brilliant comeback! 🎉', 'Patience paid off!', 'That\'s it! Keep going 💪', "Well done, you didn't give up!"],
        titles: [
          { title: 'Expert', lines: ['Not a single mistake — bravo!', 'A perfect score! 🎓', "You're the best today.", 'Excellent preparation!'] },
          { title: 'Top Student', lines: ['Almost perfect!', 'A very good result 👏', 'So close — no mistakes next time!', 'Great work!'] },
          { title: 'Explorer', lines: ['Good effort, keep going!', "Review the topic and you'll ace it.", "You're halfway there — good!", 'Every mistake is a lesson for next time.'] },
          { title: 'Hard Worker', lines: ['It was tough, but you stayed to the end.', 'Time to review the topic 📚', 'Patience pays off.', 'Next game will surely be better!'] },
          { title: 'Just Starting', lines: ['Every master was once a beginner.', "Today's the start — tomorrow, results!", "Don't give up, knowledge will come 💪", 'Learning is a journey.'] },
        ],
        classBad: ["This one was hard for everyone — let's go over it.", "A tough question! Let's discuss 🤔", 'Many got it wrong — so this topic matters.', "Let's work through this one together."],
        classAll: ['All correct! Bravo 🎉', 'The whole class — one team!', 'Excellent! Everyone knew it.', 'Great result, class! 👏'],
        classSolo: ['{name} — the only right answer! 👏', 'Bravo, {name}!', '{name} is ahead of everyone this time!', '{name} saved the class!'],
      },
    },
  };

  // "Xalta": ro'yxatdagi gaplar aralashtirilib navbat bilan beriladi, hammasi chiqqach qaytadan.
  function bagPick(key, list) {
    let bag = [];
    try { bag = JSON.parse(sessionStorage.getItem('qz.quip.' + key) || '[]'); } catch (e) { bag = []; }
    bag = bag.filter((i) => Number.isInteger(i) && i < list.length);
    if (!bag.length) {
      bag = list.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    const idx = bag.shift();
    try { sessionStorage.setItem('qz.quip.' + key, JSON.stringify(bag)); } catch (e) { /* xotira yo'q */ }
    return list[idx];
  }

  const lang = () => (window.I18N && Q[window.I18N.lang] ? window.I18N.lang : 'uz');
  const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s);
  const set = (level) => Q[lang()][level === 'soft' ? 'soft' : 'spicy'];

  // Ketma-ket n-xato uchun gap
  function wrong(level, n) {
    if (!level || level === 'off' || !(n > 0)) return null;
    const list = set(level).wrong;
    const i = Math.min(n, list.length) - 1;
    return bagPick(`${lang()}.${level}.w${i}`, list[i]);
  }
  // Ketma-ket n-to'g'ri javob uchun gap
  function right(level, n) {
    if (!level || level === 'off' || !(n > 0)) return null;
    const list = set(level).right;
    const i = Math.min(n, list.length) - 1;
    return bagPick(`${lang()}.${level}.r${i}`, list[i]);
  }
  // Ketma-ket xatolardan keyingi birinchi to'g'ri javob
  function comeback(level, n) {
    if (!level || level === 'off' || !(n >= 2)) return null;
    const big = n >= 5;
    return bagPick(`${lang()}.${level}.cb${big ? 'B' : ''}`, set(level)[big ? 'comebackBig' : 'comeback']);
  }
  // O'yin oxiri: jami xatolar soniga qarab unvon
  function title(level, mistakes) {
    if (!level || level === 'off' || !(mistakes >= 0)) return null;
    const i = mistakes === 0 ? 0 : mistakes <= 2 ? 1 : mistakes <= 5 ? 2 : mistakes <= 8 ? 3 : 4;
    const tt = set(level).titles[i];
    return { title: tt.title, line: bagPick(`${lang()}.${level}.t${i}`, tt.lines), tier: i };
  }
  // Katta ekran: butun sinf natijasi
  function classLine(level, kind, vars) {
    if (!level || level === 'off') return null;
    const key = { bad: 'classBad', all: 'classAll', solo: 'classSolo' }[kind];
    if (!key) return null;
    return fill(bagPick(`${lang()}.${level}.${key}`, set(level)[key]), vars);
  }

  window.QUIPS = { wrong, right, comeback, title, classLine, _data: Q };
})();
