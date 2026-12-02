/* Tarjimalar: o'zbekcha (lotin), ruscha, inglizcha */
(function () {
  'use strict';

  const D = {};

  D.uz = {
    // umumiy
    enter: 'Kirish', letsGo: 'Tayyor, ketdik!', submit: 'Yuborish', next: 'Keyingi', finish: 'Yakunlash', cancel: 'Bekor qilish',
    save: 'Saqlash', remove: "O'chirish", delete: "O'chirish", edit: 'Tahrirlash', play: "O'ynash", more: "Yana",
    duplicate: 'Nusxa olish', copy: 'nusxa', optional: '(ixtiyoriy)', search: 'Qidirish…', sound: 'Ovoz', fullscreen: "To'liq ekran",
    askPassword: 'Boshqaruv parolini kiriting:', reconnecting: 'Qayta ulanmoqda…', backHome: 'Bosh sahifa', backLibrary: 'Viktorinalarim',
    pin: 'PIN', name: 'Ism', points: 'ball', progress: 'Jarayon', correctShort: "To'g'ri", correctWord: "to'g'ri", teamWord: 'Jamoa',
    true: "To'g'ri", false: "Noto'g'ri", seconds: '{n} soniya',
    // o'yinchi
    joinTitle: "O'yinga qo'shiling", joinLead: 'Boshlovchi ekranidagi PIN kodni kiriting', pinPlaceholder: 'PIN kod',
    hostLink: "O'z viktorinangizni yarating va o'tkazing →", nickPlaceholder: 'Ismingiz', randomName: 'Tasodifiy ism',
    otherPin: 'Boshqa PIN kiritish', youAreIn: 'Siz o\'yindasiz!', seeName: 'Ismingizni boshlovchi ekranida ko\'ryapsizmi? Boshlanishini kuting.',
    yourTeam: 'Jamoangiz:', leave: "O'yindan chiqish", leaveConfirm: "Haqiqatan o'yindan chiqasizmi?", waitNext: 'Keyingi savolni kuting…',
    questionOf: 'Savol {n} / {total}', getReady: 'Tayyorlaning!', timeUp: 'Vaqt tugadi!', waitOthers: 'Boshqalar javob berishini kutamiz…',
    answerSent: 'Javob qabul qilindi!', thanks: 'Rahmat!', noAnswer: 'Javob berilmadi', correct: "To'g'ri!", wrong: "Noto'g'ri",
    streak: 'Ketma-ket {n} ta to\'g\'ri', rankOf: 'Siz {rank}-o\'rindasiz ({players} kishidan)', pickMany: 'Bir nechta javob tanlash mumkin',
    typeHere: 'Javobni yozing', oneWord: "Bir-ikki so'z", writeAnswer: 'Fikringizni yozing', orderHint: "Tugmalar bilan to'g'ri tartibga keltiring",
    pinHint: 'Rasmda kerakli joyga bosing', lookAtScreen: 'Ekranga qarang', moveUp: 'Yuqoriga', moveDown: 'Pastga',
    correctAnswer: "To'g'ri javob", correctOrder: "To'g'ri tartib", yourAnswer: 'Sizning javobingiz', allDone: 'Hamma savollar tugadi!',
    correctOf: "{total} tadan {n} tasi to'g'ri", waitHostEnd: 'Boshlovchi o\'yinni yakunlashini kuting.', placeN: '{rank}-o\'rin!',
    ofPlayers: '{players} ta ishtirokchi orasida', teamPlace: 'jamoasi {rank}-o\'rinda', playAgain: "Yana o'ynash",
    kickedTitle: "Siz o'yindan chiqarildingiz", kickedText: 'Boshlovchi sizni o\'yindan chiqardi.',
    endedTitle: "O'yin yopildi", endedText: 'Boshlovchi bu o\'yinni yopdi.',
    // rejimlar
    'mode.classic': 'Rejim: klassik — tez va to\'g\'ri javob ko\'proq ball beradi',
    'mode.accuracy': 'Rejim: aniqlik — tezlik emas, to\'g\'rilik muhim',
    'mode.team': 'Rejim: jamoaviy — jamoangiz uchun ball yig\'ing',
    'mode.self': "Rejim: mustaqil — savollarga o'z tezligingizda javob berasiz",
    'modeName.classic': 'Klassik', 'modeName.accuracy': 'Aniqlik', 'modeName.team': 'Jamoaviy', 'modeName.self': 'Mustaqil',
    'modeDesc.classic': "Hamma bir vaqtda o'ynaydi. Tezroq to'g'ri javob — ko'proq ball.",
    'modeDesc.accuracy': "Tezlik hisobga olinmaydi: har bir to'g'ri javob 1000 ball.",
    'modeDesc.team': "O'yinchilar jamoalarga bo'linadi, jamoa bali — a'zolarning o'rtachasi.",
    'modeDesc.self': "Har kim savollarni o'z tezligida yechadi, to'g'ri javob darhol ko'rsatiladi. Uy vazifasi uchun qulay.",
    // jamoalar
    'team.0': 'Lochinlar', 'team.1': 'Sherlar', 'team.2': 'Delfinlar', 'team.3': 'Burgutlar', 'team.4': 'Qoplonlar', 'team.5': 'Bo\'rilar',
    // savol turlari
    'type.quiz': 'Test', 'type.truefalse': "To'g'ri / noto'g'ri", 'type.type': 'Javob yozish', 'type.puzzle': 'Tartiblash',
    'type.slider': 'Shkala (son)', 'type.pin': 'Rasmda belgilash', 'type.poll': "So'rovnoma", 'type.scale': 'Baholash',
    'type.wordcloud': "So'zlar buluti", 'type.open': 'Ochiq savol', 'type.slide': 'Slayd',
    'typeHelp.quiz': "2–6 ta variant, bitta yoki bir nechta to'g'ri javob.",
    'typeHelp.truefalse': "Ikki variant: to'g'ri yoki noto'g'ri.",
    'typeHelp.type': "O'yinchi javobni o'zi yozadi. Katta-kichik harf va tutuq belgisi farq qilmaydi.",
    'typeHelp.puzzle': "Elementlarni to'g'ri tartibda kiriting — o'yinchilarga aralashtirib ko'rsatiladi.",
    'typeHelp.slider': "O'yinchi shkalada sonni tanlaydi. Ruxsat etilgan xatolikni belgilash mumkin.",
    'typeHelp.pin': "Rasm yuklang va to'g'ri joyni belgilang. O'yinchi rasmga nuqta qo'yadi.",
    'typeHelp.poll': "To'g'ri javob yo'q — fikrlarni yig'ish uchun. Ball berilmaydi.",
    'typeHelp.scale': 'Masalan, 1 dan 5 gacha baholash. Ball berilmaydi.',
    'typeHelp.wordcloud': "Qisqa javoblar so'zlar buluti bo'lib chiqadi. Ball berilmaydi.",
    'typeHelp.open': 'Erkin matnli javob (250 belgigacha). Ball berilmaydi.',
    'typeHelp.slide': "Ma'lumot yoki tushuntirish uchun slayd. Javob talab qilinmaydi.",
    // boshlovchi
    youHost: 'Siz boshlovchisiz', nQuestions: '{n} ta savol', chooseMode: "O'yin rejimini tanlang", options: 'Sozlamalar',
    teamCount: 'Jamoalar soni', 'opt.showOnDevices': "Savol va variantlarni telefonlarda ham ko'rsatish",
    'opt.shuffle': 'Javob variantlarini aralashtirish', 'opt.streak': "Ketma-ket to'g'ri javob bonusi",
    'opt.lateJoin': "O'yin boshlangandan keyin ham qo'shilishga ruxsat", openLobby: 'Lobbini ochish',
    quizHasProblems: "Viktorinada to'ldirilmagan savollar bor.", fixInEditor: "Muharrirda tuzatish",
    joinStep1: 'Telefoningizda brauzerni oching va kiring:', joinStep2: 'Ushbu PIN kodni kiriting:',
    qrAlt: "O'yinga kirish uchun QR kod", orScan: 'yoki QR kodni skanerlang', waitingPlayers: "O'yinchilar kutilmoqda…",
    lock: 'Qulflash', unlock: 'Qulfdan chiqarish', start: 'Boshlash', kick: 'Chiqarib yuborish', kickConfirm: '{name} o\'yindan chiqarilsinmi?',
    closeConfirm: "O'yin yopilsinmi? Barcha o'yinchilar chiqib ketadi.", endGame: 'Yakunlash', endConfirm: "O'yin hozir yakunlansinmi?",
    skip: "O'tkazib yuborish", answers: 'javob', 'hint.type': 'Javobni telefoningizda yozing', 'hint.wordcloud': "Telefoningizda bir-ikki so'z yozing",
    'hint.open': 'Fikringizni telefoningizda yozing', 'hint.slider': 'Telefoningizda {min} dan {max} gacha sonni tanlang',
    'hint.puzzle': "Telefoningizda to'g'ri tartibga keltiring", finalResults: 'Yakuniy natijalar', scoreboard: 'Reyting',
    nAnswered: '{n} ta javob', nCorrect: "{n} ta to'g'ri", average: "O'rtacha", noAnswers: "Javoblar yo'q",
    noPlayers: "O'yinchilar yo'q", liveProgress: 'Jonli jarayon', finishShow: 'Yakunlash va natijalar',
    finishedN: '{total} tadan {n} kishi tugatdi', teamWins: 'G\'olib jamoa: {team}!', downloadCsv: 'Natijalarni yuklab olish (CSV)',
    fullReport: "To'liq hisobot", perQuestion: "Savollar bo'yicha",
    // kutubxona
    joinAGame: "O'yinga kirish", myQuizzes: 'Viktorinalarim', allFree: "Barcha savol turlari va o'yin rejimlari tekin.",
    importJson: 'Import (JSON)', newQuiz: 'Yangi viktorina', noQuizzes: "Hali viktorina yo'q.", createFirst: 'Birinchisini yarating',
    needsFix: '{n} ta savolni to\'ldirish kerak', exportJson: 'Eksport (JSON)', duplicated: 'Nusxa olindi', deleted: "O'chirildi",
    deleteConfirm: '"{title}" o\'chirilsinmi?', imported: '{n} ta viktorina import qilindi',
    // muharrir
    quizTitle: 'Viktorina nomi', unsavedLeave: "Saqlanmagan o'zgarishlar bor. Chiqib ketasizmi?", saveFirst: 'Avval saqlang',
    saved: 'Saqlandi', savedWithProblems: 'Saqlandi, lekin {n} ta muammo bor', quizSettings: 'Viktorina sozlamalari',
    description: 'Tavsif', cover: 'Muqova rasmi', uploadImage: 'Rasm yuklash', changeImage: 'Rasmni almashtirish',
    addQuestion: "Savol qo'shish", hasProblems: "To'ldirilmagan", needOneQuestion: "Kamida bitta savol bo'lishi kerak",
    deleteQuestion: "Savol o'chirilsinmi?", questionType: 'Savol turi', timeLimit: 'Vaqt', pointsLabel: 'Ball',
    'pts.standard': 'Oddiy', 'pts.double': 'Ikki baravar', 'pts.none': "Ballsiz", questionText: 'Savol matnini yozing',
    optionalImage: "Rasm (ixtiyoriy)", pinNeedsImage: 'Bu savol turi uchun rasm kerak', tfHint: "To'g'ri javobni tanlang",
    acceptedAnswer: 'Qabul qilinadigan javob', typeAcceptHint: "Bir nechta to'g'ri yozilishni qo'shishingiz mumkin (masalan: 5, besh).",
    puzzleItem: 'Element', puzzleHint: "To'g'ri tartibda yozing (yuqoridan pastga).", addMore: "Yana qo'shish",
    'slider.min': 'Eng kichik', 'slider.max': 'Eng katta', 'slider.step': 'Qadam', 'slider.correct': "To'g'ri javob", 'slider.tolerance': 'Ruxsat etilgan xato (±)',
    scaleLow: 'Past baho yorlig\'i', scaleHigh: 'Yuqori baho yorlig\'i', scaleSteps: 'Baholar soni',
    answerN: 'Javob {n}', markCorrect: "To'g'ri deb belgilash", addOption: "Variant qo'shish", multiCorrect: "Bir nechta to'g'ri javob",
    pinEditHint: "Rasmda to'g'ri joyga bosing. Doira ichiga tushgan javob to'g'ri hisoblanadi.", pinRadius: 'Doira kattaligi',
    'problem.noText': 'Savol matni yozilmagan', 'problem.fewOptions': "Kamida 2 ta variant to'ldiring",
    'problem.noCorrect': "To'g'ri javob belgilanmagan", 'problem.noAccepted': "Kamida bitta to'g'ri javob yozing",
    'problem.fewItems': "Kamida 2 ta element to'ldiring", 'problem.noImage': 'Rasm yuklanmagan',
    // xatolar
    'err.auth': "Parol noto'g'ri", 'err.notFound': 'Topilmadi', 'err.invalidQuiz': "Viktorinada to'ldirilmagan savollar bor",
    'err.noGame': 'Bunday PIN bilan o\'yin topilmadi', 'err.tooMany': 'Juda ko\'p urinish. Bir daqiqadan keyin qayta urining.',
    'err.ended': "Bu o'yin tugagan", 'err.locked': 'Boshlovchi o\'yinni qulflagan', 'err.started': "O'yin allaqachon boshlangan",
    'err.full': "O'yin to'lgan", 'err.noName': 'Ismingizni kiriting', 'err.nameTaken': 'Bu ism band, boshqasini tanlang',
    'err.closed': 'Javob qabul qilish yopilgan', 'err.already': 'Siz allaqachon javob bergansiz', 'err.invalid': "Javob noto'g'ri formatda",
    'err.phase': 'Hozir bu amalni bajarib bo\'lmaydi', 'err.notHost': 'Siz bu o\'yinning boshlovchisi emassiz',
    'err.noPlayers': "Hali birorta o'yinchi qo'shilmadi", 'err.self': "Mustaqil rejimda o'yinchilar o'zi o'tadi",
    'err.network': "Aloqa yo'q. Internetni tekshiring.", 'err.pinShort': 'PIN 6 ta raqamdan iborat', 'err.gameGone': "O'yin endi mavjud emas",
    'err.badFile': "Fayl o'qilmadi (JSON kerak)", 'err.saveFailed': 'Saqlab bo\'lmadi',
  };

  D.ru = {
    enter: 'Войти', letsGo: 'Готов, поехали!', submit: 'Отправить', next: 'Далее', finish: 'Завершить', cancel: 'Отмена',
    save: 'Сохранить', remove: 'Удалить', delete: 'Удалить', edit: 'Изменить', play: 'Играть', more: 'Ещё',
    duplicate: 'Дублировать', copy: 'копия', optional: '(необязательно)', search: 'Поиск…', sound: 'Звук', fullscreen: 'Во весь экран',
    askPassword: 'Введите пароль управления:', reconnecting: 'Переподключение…', backHome: 'На главную', backLibrary: 'Мои викторины',
    pin: 'PIN', name: 'Имя', points: 'очков', progress: 'Прогресс', correctShort: 'Верно', correctWord: 'верно', teamWord: 'Команда',
    true: 'Верно', false: 'Неверно', seconds: '{n} сек',
    joinTitle: 'Присоединяйтесь к игре', joinLead: 'Введите PIN-код с экрана ведущего', pinPlaceholder: 'PIN-код',
    hostLink: 'Создайте и проведите свою викторину →', nickPlaceholder: 'Ваше имя', randomName: 'Случайное имя',
    otherPin: 'Ввести другой PIN', youAreIn: 'Вы в игре!', seeName: 'Видите своё имя на экране ведущего? Ждите начала.',
    yourTeam: 'Ваша команда:', leave: 'Выйти из игры', leaveConfirm: 'Точно выйти из игры?', waitNext: 'Ждите следующий вопрос…',
    questionOf: 'Вопрос {n} из {total}', getReady: 'Приготовьтесь!', timeUp: 'Время вышло!', waitOthers: 'Ждём ответов остальных…',
    answerSent: 'Ответ принят!', thanks: 'Спасибо!', noAnswer: 'Нет ответа', correct: 'Верно!', wrong: 'Неверно',
    streak: '{n} верных подряд', rankOf: 'Вы на {rank}-м месте (из {players})', pickMany: 'Можно выбрать несколько ответов',
    typeHere: 'Напишите ответ', oneWord: 'Одно-два слова', writeAnswer: 'Напишите своё мнение', orderHint: 'Расставьте в правильном порядке кнопками',
    pinHint: 'Нажмите на нужное место на картинке', lookAtScreen: 'Смотрите на экран', moveUp: 'Вверх', moveDown: 'Вниз',
    correctAnswer: 'Правильный ответ', correctOrder: 'Правильный порядок', yourAnswer: 'Ваш ответ', allDone: 'Все вопросы пройдены!',
    correctOf: '{n} из {total} верно', waitHostEnd: 'Ждите, пока ведущий завершит игру.', placeN: '{rank}-е место!',
    ofPlayers: 'среди {players} участников', teamPlace: 'на {rank}-м месте', playAgain: 'Играть ещё',
    kickedTitle: 'Вас исключили из игры', kickedText: 'Ведущий удалил вас из игры.',
    endedTitle: 'Игра закрыта', endedText: 'Ведущий закрыл эту игру.',
    'mode.classic': 'Режим: классика — быстрый и верный ответ даёт больше очков',
    'mode.accuracy': 'Режим: точность — важна правильность, а не скорость',
    'mode.team': 'Режим: командный — набирайте очки для своей команды',
    'mode.self': 'Режим: самостоятельный — отвечайте в своём темпе',
    'modeName.classic': 'Классика', 'modeName.accuracy': 'Точность', 'modeName.team': 'Командный', 'modeName.self': 'Самостоятельный',
    'modeDesc.classic': 'Все играют одновременно. Быстрее верный ответ — больше очков.',
    'modeDesc.accuracy': 'Скорость не учитывается: каждый верный ответ — 1000 очков.',
    'modeDesc.team': 'Игроки делятся на команды, очки команды — среднее участников.',
    'modeDesc.self': 'Каждый проходит вопросы в своём темпе и сразу видит правильный ответ. Удобно для домашних заданий.',
    'team.0': 'Соколы', 'team.1': 'Львы', 'team.2': 'Дельфины', 'team.3': 'Орлы', 'team.4': 'Барсы', 'team.5': 'Волки',
    'type.quiz': 'Тест', 'type.truefalse': 'Верно / неверно', 'type.type': 'Ввод ответа', 'type.puzzle': 'Порядок',
    'type.slider': 'Шкала (число)', 'type.pin': 'Отметка на картинке', 'type.poll': 'Опрос', 'type.scale': 'Оценка',
    'type.wordcloud': 'Облако слов', 'type.open': 'Открытый вопрос', 'type.slide': 'Слайд',
    'typeHelp.quiz': '2–6 вариантов, один или несколько правильных.',
    'typeHelp.truefalse': 'Два варианта: верно или неверно.',
    'typeHelp.type': 'Игрок сам пишет ответ. Регистр и апострофы не важны.',
    'typeHelp.puzzle': 'Введите элементы в правильном порядке — игрокам они покажутся перемешанными.',
    'typeHelp.slider': 'Игрок выбирает число на шкале. Можно задать допустимую погрешность.',
    'typeHelp.pin': 'Загрузите картинку и отметьте правильное место. Игрок ставит точку.',
    'typeHelp.poll': 'Нет правильного ответа — для сбора мнений. Без очков.',
    'typeHelp.scale': 'Например, оценка от 1 до 5. Без очков.',
    'typeHelp.wordcloud': 'Короткие ответы складываются в облако слов. Без очков.',
    'typeHelp.open': 'Свободный текстовый ответ (до 250 символов). Без очков.',
    'typeHelp.slide': 'Слайд с информацией или пояснением. Ответ не нужен.',
    youHost: 'Вы ведущий', nQuestions: '{n} вопр.', chooseMode: 'Выберите режим игры', options: 'Настройки',
    teamCount: 'Количество команд', 'opt.showOnDevices': 'Показывать вопрос и варианты на телефонах',
    'opt.shuffle': 'Перемешивать варианты ответов', 'opt.streak': 'Бонус за серию верных ответов',
    'opt.lateJoin': 'Разрешить вход после начала игры', openLobby: 'Открыть лобби',
    quizHasProblems: 'В викторине есть незаполненные вопросы.', fixInEditor: 'Исправить в редакторе',
    joinStep1: 'Откройте в браузере телефона:', joinStep2: 'Введите этот PIN-код:',
    qrAlt: 'QR-код для входа в игру', orScan: 'или отсканируйте QR-код', waitingPlayers: 'Ждём игроков…',
    lock: 'Закрыть вход', unlock: 'Открыть вход', start: 'Начать', kick: 'Исключить', kickConfirm: 'Исключить {name}?',
    closeConfirm: 'Закрыть игру? Все игроки выйдут.', endGame: 'Завершить', endConfirm: 'Завершить игру сейчас?',
    skip: 'Пропустить', answers: 'ответов', 'hint.type': 'Напишите ответ на телефоне', 'hint.wordcloud': 'Напишите одно-два слова на телефоне',
    'hint.open': 'Напишите мнение на телефоне', 'hint.slider': 'Выберите число от {min} до {max} на телефоне',
    'hint.puzzle': 'Расставьте по порядку на телефоне', finalResults: 'Итоги', scoreboard: 'Рейтинг',
    nAnswered: 'ответов: {n}', nCorrect: 'верных: {n}', average: 'Среднее', noAnswers: 'Нет ответов',
    noPlayers: 'Нет игроков', liveProgress: 'Прогресс в реальном времени', finishShow: 'Завершить и показать итоги',
    finishedN: 'закончили {n} из {total}', teamWins: 'Победила команда {team}!', downloadCsv: 'Скачать результаты (CSV)',
    fullReport: 'Полный отчёт', perQuestion: 'По вопросам',
    joinAGame: 'Войти в игру', myQuizzes: 'Мои викторины', allFree: 'Все типы вопросов и режимы игры бесплатны.',
    importJson: 'Импорт (JSON)', newQuiz: 'Новая викторина', noQuizzes: 'Викторин пока нет.', createFirst: 'Создать первую',
    needsFix: 'Нужно заполнить вопросов: {n}', exportJson: 'Экспорт (JSON)', duplicated: 'Копия создана', deleted: 'Удалено',
    deleteConfirm: 'Удалить «{title}»?', imported: 'Импортировано викторин: {n}',
    quizTitle: 'Название викторины', unsavedLeave: 'Есть несохранённые изменения. Уйти?', saveFirst: 'Сначала сохраните',
    saved: 'Сохранено', savedWithProblems: 'Сохранено, но есть проблемы: {n}', quizSettings: 'Настройки викторины',
    description: 'Описание', cover: 'Обложка', uploadImage: 'Загрузить картинку', changeImage: 'Заменить картинку',
    addQuestion: 'Добавить вопрос', hasProblems: 'Не заполнено', needOneQuestion: 'Нужен хотя бы один вопрос',
    deleteQuestion: 'Удалить вопрос?', questionType: 'Тип вопроса', timeLimit: 'Время', pointsLabel: 'Очки',
    'pts.standard': 'Обычные', 'pts.double': 'Двойные', 'pts.none': 'Без очков', questionText: 'Введите текст вопроса',
    optionalImage: 'Картинка (необязательно)', pinNeedsImage: 'Для этого типа нужна картинка', tfHint: 'Выберите правильный ответ',
    acceptedAnswer: 'Принимаемый ответ', typeAcceptHint: 'Можно добавить несколько вариантов написания (например: 5, пять).',
    puzzleItem: 'Элемент', puzzleHint: 'Введите в правильном порядке (сверху вниз).', addMore: 'Добавить ещё',
    'slider.min': 'Минимум', 'slider.max': 'Максимум', 'slider.step': 'Шаг', 'slider.correct': 'Правильный ответ', 'slider.tolerance': 'Допуск (±)',
    scaleLow: 'Подпись низкой оценки', scaleHigh: 'Подпись высокой оценки', scaleSteps: 'Количество оценок',
    answerN: 'Ответ {n}', markCorrect: 'Отметить как правильный', addOption: 'Добавить вариант', multiCorrect: 'Несколько правильных',
    pinEditHint: 'Нажмите на правильное место. Ответ внутри круга засчитывается.', pinRadius: 'Размер круга',
    'problem.noText': 'Нет текста вопроса', 'problem.fewOptions': 'Заполните хотя бы 2 варианта',
    'problem.noCorrect': 'Не отмечен правильный ответ', 'problem.noAccepted': 'Укажите хотя бы один правильный ответ',
    'problem.fewItems': 'Заполните хотя бы 2 элемента', 'problem.noImage': 'Не загружена картинка',
    'err.auth': 'Неверный пароль', 'err.notFound': 'Не найдено', 'err.invalidQuiz': 'В викторине есть незаполненные вопросы',
    'err.noGame': 'Игра с таким PIN не найдена', 'err.tooMany': 'Слишком много попыток. Попробуйте через минуту.',
    'err.ended': 'Эта игра завершена', 'err.locked': 'Ведущий закрыл вход', 'err.started': 'Игра уже началась',
    'err.full': 'Игра заполнена', 'err.noName': 'Введите имя', 'err.nameTaken': 'Это имя занято, выберите другое',
    'err.closed': 'Приём ответов закрыт', 'err.already': 'Вы уже ответили', 'err.invalid': 'Неверный формат ответа',
    'err.phase': 'Сейчас это действие недоступно', 'err.notHost': 'Вы не ведущий этой игры',
    'err.noPlayers': 'Ещё нет игроков', 'err.self': 'В самостоятельном режиме игроки идут сами',
    'err.network': 'Нет связи. Проверьте интернет.', 'err.pinShort': 'PIN состоит из 6 цифр', 'err.gameGone': 'Игра больше не существует',
    'err.badFile': 'Не удалось прочитать файл (нужен JSON)', 'err.saveFailed': 'Не удалось сохранить',
  };

  D.en = {
    enter: 'Enter', letsGo: "OK, let's go!", submit: 'Submit', next: 'Next', finish: 'Finish', cancel: 'Cancel',
    save: 'Save', remove: 'Remove', delete: 'Delete', edit: 'Edit', play: 'Play', more: 'More',
    duplicate: 'Duplicate', copy: 'copy', optional: '(optional)', search: 'Search…', sound: 'Sound', fullscreen: 'Full screen',
    askPassword: 'Enter the admin password:', reconnecting: 'Reconnecting…', backHome: 'Home', backLibrary: 'My quizzes',
    pin: 'PIN', name: 'Name', points: 'points', progress: 'Progress', correctShort: 'Correct', correctWord: 'correct', teamWord: 'Team',
    true: 'True', false: 'False', seconds: '{n} sec',
    joinTitle: 'Join a game', joinLead: "Enter the PIN shown on the host's screen", pinPlaceholder: 'Game PIN',
    hostLink: 'Create and host your own quiz →', nickPlaceholder: 'Your name', randomName: 'Random name',
    otherPin: 'Enter a different PIN', youAreIn: "You're in!", seeName: "See your name on the host's screen? Wait for the start.",
    yourTeam: 'Your team:', leave: 'Leave game', leaveConfirm: 'Leave the game?', waitNext: 'Wait for the next question…',
    questionOf: 'Question {n} of {total}', getReady: 'Get ready!', timeUp: "Time's up!", waitOthers: 'Waiting for the others…',
    answerSent: 'Answer received!', thanks: 'Thanks!', noAnswer: 'No answer', correct: 'Correct!', wrong: 'Wrong',
    streak: '{n} correct in a row', rankOf: "You're in place {rank} (of {players})", pickMany: 'You can pick more than one',
    typeHere: 'Type your answer', oneWord: 'A word or two', writeAnswer: 'Write your thoughts', orderHint: 'Use the buttons to put them in order',
    pinHint: 'Tap the right spot on the picture', lookAtScreen: 'Look at the screen', moveUp: 'Move up', moveDown: 'Move down',
    correctAnswer: 'Correct answer', correctOrder: 'Correct order', yourAnswer: 'Your answer', allDone: 'All questions done!',
    correctOf: '{n} of {total} correct', waitHostEnd: 'Wait for the host to end the game.', placeN: 'Place {rank}!',
    ofPlayers: 'out of {players} players', teamPlace: 'is in place {rank}', playAgain: 'Play again',
    kickedTitle: 'You were removed', kickedText: 'The host removed you from the game.',
    endedTitle: 'Game closed', endedText: 'The host closed this game.',
    'mode.classic': 'Mode: classic — fast, correct answers score more',
    'mode.accuracy': 'Mode: accuracy — being right matters, not speed',
    'mode.team': 'Mode: team — score points for your team',
    'mode.self': 'Mode: self-paced — answer at your own speed',
    'modeName.classic': 'Classic', 'modeName.accuracy': 'Accuracy', 'modeName.team': 'Team', 'modeName.self': 'Self-paced',
    'modeDesc.classic': 'Everyone plays at once. Faster correct answers score more.',
    'modeDesc.accuracy': 'Speed does not count: every correct answer is 1000 points.',
    'modeDesc.team': "Players are split into teams; a team's score is its members' average.",
    'modeDesc.self': 'Everyone works through the questions at their own pace and sees the answer right away. Good for homework.',
    'team.0': 'Falcons', 'team.1': 'Lions', 'team.2': 'Dolphins', 'team.3': 'Eagles', 'team.4': 'Leopards', 'team.5': 'Wolves',
    'type.quiz': 'Quiz', 'type.truefalse': 'True / false', 'type.type': 'Type answer', 'type.puzzle': 'Order',
    'type.slider': 'Slider (number)', 'type.pin': 'Pin on image', 'type.poll': 'Poll', 'type.scale': 'Rating scale',
    'type.wordcloud': 'Word cloud', 'type.open': 'Open-ended', 'type.slide': 'Slide',
    'typeHelp.quiz': '2–6 options, one or more correct answers.',
    'typeHelp.truefalse': 'Two options: true or false.',
    'typeHelp.type': 'Players type the answer. Case and apostrophes are ignored.',
    'typeHelp.puzzle': 'Enter the items in the correct order — players see them shuffled.',
    'typeHelp.slider': 'Players pick a number on a slider. You can allow a margin of error.',
    'typeHelp.pin': 'Upload a picture and mark the right spot. Players drop a pin.',
    'typeHelp.poll': 'No right answer — for collecting opinions. No points.',
    'typeHelp.scale': 'For example, rate from 1 to 5. No points.',
    'typeHelp.wordcloud': 'Short answers become a word cloud. No points.',
    'typeHelp.open': 'Free text answer (up to 250 characters). No points.',
    'typeHelp.slide': 'A slide with information or an explanation. No answer needed.',
    youHost: "You're hosting", nQuestions: '{n} questions', chooseMode: 'Choose a game mode', options: 'Options',
    teamCount: 'Number of teams', 'opt.showOnDevices': 'Show the question and options on phones too',
    'opt.shuffle': 'Shuffle answer options', 'opt.streak': 'Bonus for answer streaks',
    'opt.lateJoin': 'Allow joining after the game starts', openLobby: 'Open lobby',
    quizHasProblems: 'This quiz has unfinished questions.', fixInEditor: 'Fix in the editor',
    joinStep1: 'On your phone, open:', joinStep2: 'Enter this PIN:',
    qrAlt: 'QR code to join the game', orScan: 'or scan the QR code', waitingPlayers: 'Waiting for players…',
    lock: 'Lock', unlock: 'Unlock', start: 'Start', kick: 'Remove', kickConfirm: 'Remove {name}?',
    closeConfirm: 'Close the game? All players will leave.', endGame: 'End', endConfirm: 'End the game now?',
    skip: 'Skip', answers: 'answers', 'hint.type': 'Type your answer on your phone', 'hint.wordcloud': 'Type a word or two on your phone',
    'hint.open': 'Write your thoughts on your phone', 'hint.slider': 'Pick a number from {min} to {max} on your phone',
    'hint.puzzle': 'Put them in order on your phone', finalResults: 'Final results', scoreboard: 'Scoreboard',
    nAnswered: '{n} answered', nCorrect: '{n} correct', average: 'Average', noAnswers: 'No answers',
    noPlayers: 'No players', liveProgress: 'Live progress', finishShow: 'End and show results',
    finishedN: '{n} of {total} finished', teamWins: 'Winning team: {team}!', downloadCsv: 'Download results (CSV)',
    fullReport: 'Full report', perQuestion: 'By question',
    joinAGame: 'Join a game', myQuizzes: 'My quizzes', allFree: 'Every question type and game mode is free.',
    importJson: 'Import (JSON)', newQuiz: 'New quiz', noQuizzes: 'No quizzes yet.', createFirst: 'Create your first',
    needsFix: '{n} questions need finishing', exportJson: 'Export (JSON)', duplicated: 'Duplicated', deleted: 'Deleted',
    deleteConfirm: 'Delete "{title}"?', imported: '{n} quizzes imported',
    quizTitle: 'Quiz title', unsavedLeave: 'You have unsaved changes. Leave anyway?', saveFirst: 'Save first',
    saved: 'Saved', savedWithProblems: 'Saved, but {n} problems remain', quizSettings: 'Quiz settings',
    description: 'Description', cover: 'Cover image', uploadImage: 'Upload image', changeImage: 'Change image',
    addQuestion: 'Add question', hasProblems: 'Unfinished', needOneQuestion: 'A quiz needs at least one question',
    deleteQuestion: 'Delete this question?', questionType: 'Question type', timeLimit: 'Time', pointsLabel: 'Points',
    'pts.standard': 'Standard', 'pts.double': 'Double', 'pts.none': 'No points', questionText: 'Type your question',
    optionalImage: 'Image (optional)', pinNeedsImage: 'This question type needs an image', tfHint: 'Choose the correct answer',
    acceptedAnswer: 'Accepted answer', typeAcceptHint: 'You can add several accepted spellings (e.g. 5, five).',
    puzzleItem: 'Item', puzzleHint: 'Enter them in the correct order (top to bottom).', addMore: 'Add more',
    'slider.min': 'Minimum', 'slider.max': 'Maximum', 'slider.step': 'Step', 'slider.correct': 'Correct answer', 'slider.tolerance': 'Margin (±)',
    scaleLow: 'Low label', scaleHigh: 'High label', scaleSteps: 'Number of steps',
    answerN: 'Answer {n}', markCorrect: 'Mark as correct', addOption: 'Add option', multiCorrect: 'More than one correct answer',
    pinEditHint: 'Click the correct spot. Answers inside the circle count as correct.', pinRadius: 'Circle size',
    'problem.noText': 'The question has no text', 'problem.fewOptions': 'Fill in at least 2 options',
    'problem.noCorrect': 'No correct answer marked', 'problem.noAccepted': 'Add at least one accepted answer',
    'problem.fewItems': 'Fill in at least 2 items', 'problem.noImage': 'No image uploaded',
    'err.auth': 'Wrong password', 'err.notFound': 'Not found', 'err.invalidQuiz': 'This quiz has unfinished questions',
    'err.noGame': 'No game found with that PIN', 'err.tooMany': 'Too many tries. Try again in a minute.',
    'err.ended': 'This game has ended', 'err.locked': 'The host has locked the game', 'err.started': 'The game has already started',
    'err.full': 'The game is full', 'err.noName': 'Enter your name', 'err.nameTaken': 'That name is taken, pick another',
    'err.closed': 'Answers are closed', 'err.already': 'You already answered', 'err.invalid': 'That answer is not valid',
    'err.phase': "That can't be done right now", 'err.notHost': "You're not the host of this game",
    'err.noPlayers': 'No players have joined yet', 'err.self': 'In self-paced mode players move on themselves',
    'err.network': 'No connection. Check your internet.', 'err.pinShort': 'The PIN has 6 digits', 'err.gameGone': 'This game no longer exists',
    'err.badFile': "Couldn't read the file (JSON needed)", 'err.saveFailed': "Couldn't save",
  };

  const NAMES = {
    uz: { a: ['Chaqqon', 'Dono', 'Quvnoq', 'Botir', 'Zukko', 'Shijoatli', 'Mard', 'Epchil', 'Sehrli', 'Yorqin'], n: ['Tulki', 'Boyqush', 'Lochin', 'Sher', 'Delfin', 'Qoplon', 'Kiyik', 'Burgut', 'Asalari', 'Panda'] },
    ru: { a: ['Быстрый', 'Мудрый', 'Весёлый', 'Смелый', 'Хитрый', 'Ловкий', 'Яркий', 'Добрый', 'Звёздный', 'Тихий'], n: ['Лис', 'Филин', 'Сокол', 'Лев', 'Дельфин', 'Барс', 'Олень', 'Орёл', 'Енот', 'Панда'] },
    en: { a: ['Swift', 'Wise', 'Jolly', 'Brave', 'Clever', 'Nimble', 'Bright', 'Lucky', 'Cosmic', 'Quiet'], n: ['Fox', 'Owl', 'Falcon', 'Lion', 'Dolphin', 'Leopard', 'Deer', 'Eagle', 'Otter', 'Panda'] },
  };

  const LANGS = [['uz', "O'zbekcha"], ['ru', 'Русский'], ['en', 'English']];
  let lang = localStorage.getItem('bd.lang');
  if (!D[lang]) {
    const nav = (navigator.language || 'uz').slice(0, 2);
    lang = nav === 'ru' ? 'ru' : nav === 'en' ? 'en' : 'uz';
  }
  document.documentElement.lang = lang;
  const listeners = [];

  function t(key, vars) {
    let s = D[lang][key] ?? D.uz[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return s;
  }

  function setLang(l) {
    if (!D[l] || l === lang) return;
    lang = l;
    localStorage.setItem('bd.lang', l);
    document.documentElement.lang = l;
    listeners.forEach((fn) => fn(l));
  }

  function switcher() {
    const sel = document.createElement('select');
    sel.className = 'lang-switch';
    sel.setAttribute('aria-label', 'Til / Язык / Language');
    LANGS.forEach(([code, label]) => {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = label;
      if (code === lang) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => setLang(sel.value));
    return sel;
  }

  function funName() {
    const L = NAMES[lang] || NAMES.uz;
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    return `${pick(L.a)} ${pick(L.n)}`;
  }

  window.I18N = { t, setLang, switcher, funName, onChange: (fn) => listeners.push(fn), get lang() { return lang; }, _dict: D };
  window.t = t;
})();
