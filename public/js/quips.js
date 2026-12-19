/* Hazil gaplar: ketma-ket xato va to'g'ri javoblar soniga qarab telefonda, sinf natijasiga qarab katta ekranda.
   Ikki daraja: "spicy" (achchiq) va "soft" (yumshoq). Har bir holatda 4+ variant bor;
   bir xil gap ketma-ket chiqmasligi uchun har bir ro'yxat "xalta"dan navbat bilan olinadi. */
(function () {
  const Q = {
    uz: {
      spicy: {
        wrong: [
          ["Bo'ladi-bo'ladi, bu isinish edi.", "Birinchi xato — bepul. Keyingilari pullik 😏", "Hm… bunisi hisob emas, mashq edi.", "Xato qilmagan — hech narsa qilmagan.", "Shoshildingizmi? Savol qochib ketmaydi 🐢", "Barmoq tez ketdi, miyya yetib kelolmadi 🏃‍♂️🧠", "Bir marta — tasodif. Kuzatib turamiz 👀", "Mayli, bunisini domla ko'rmadi deb hisoblaymiz 🙈"],
          ["Yana? Ko'zoynakni taqib oling 🤓", "Ikkinchi xato! Bu endi tasodif emas…", "Savolni o'qidingizmi o'zi? 👀", "Ikki marta… Shubhalanyapman 🤨", "Kecha yaxshi uxlamadingizmi? 😴", "Variantlarni ko'z yumib bosyapsizmi? 🙈", "Telefon ekrani teskari emasmi? 🔄", "Ikkinchisi ham ketdi. Uchinchisini popkorn bilan kutyapmiz 🍿"],
          ["Kalla bormi, kalla?! 🧠", "Kalla bormi o'zi? Bir tekshirib ko'ring 🤔", "Uchinchi xato! Kalla qayerda, kalla?!", "Kallani ishga solish vaqti keldi! 🔧", "Kalla bor-u, ichida Wi-Fi yo'q shekilli 📶❌", "Kallani silkitib ko'ring, balki biror narsa tushar 🫨", "Kalla — shapka kiyish uchun emas! 🎩", "Kallaga qo'ng'iroq qildim — o'chirilgan 📵"],
          ["Miyya bormi, miyya?! 🧠❓", "Miyya bormi o'zi, yo uyda qoldimi? 🏠", "Miyyani yoqing, u o'chiq turibdi! 🔌", "To'rtinchi! Miyya, qaytib kel! 📢", "Miyya bor, lekin «kutish rejimi»da 💤", "Miyya: «Meni bezovta qilmang» 🚫", "Miyyani zaryadga qo'yish kerak — 0% 🔋", "Miyya ta'tilga ariza yozibdi, domla imzolamasin! ✍️"],
          ["Miyyani uyda unutib kelibsiz shekilli 🧠❌", "Miyya ta'tilga chiqibdi, xabar bermasdan 🏖", "Beshta! Endi bu iste'dod 🎭", "Kallangizda «yuklanmoqda…» yozuvi turibdi ⏳", "Beshinchi xato — besh baho emas, afsuski 😬", "Siz bilan savol o'rtasida jiddiy tushunmovchilik bor 💔", "Miyyani qidiruvga berdik. Topgan kishiga mukofot! 🔎", "Hatto derazadagi kaktus ham buni bilardi 🌵"],
          ["Bu savolni mening kalkulyatorim ham topardi 🧮", "Tanga tashlasangiz ham yaxshiroq bo'lardi 🪙", "Taxmin qilishni ham eplay olmayapsizmi? 🎯", "Miyya: «Abonent vaqtincha mavjud emas» 📵", "Oltita! Statistika ham sizdan xafa 📉", "Mushukni o'rningizga qo'ysak, kamroq xato qilardi 🐈", "Tasodifan ham to'g'ri topmayapsiz — bu ham mahorat!", "Kalla bor, miyya bor — faqat ular bir-biri bilan gaplashmayapti 🤐"],
          ["Domlaga ayting, sizga alohida test tuzsin — bo'sh varaq bilan 📄", "Ilm sizdan qochib yuribdi 🏃", "Bu darajada xato qilish uchun ham bilim kerak!", "Kitob sizni ko'rsa, yopilib qoladi 📕", "Yettinchi! Domlaning sochi oqarib ketdi 👴", "Siz test yechmayapsiz — test sizni yechyapti 🧩", "Bilim sizga yaqinlashsa, siz qochib ketyapsiz 🏃‍♀️", "Bugun miyya «fon rejimi»da ishlayapti 🌫"],
          ["Sakkizinchi! Kutubxona sizni qora ro'yxatga oldi 📚🚫", "Darslik sizni ko'rib «yo'q, yana u emas» dedi 😩", "Endi faxrlanmaymiz, lekin miriqib kulyapmiz 😂", "Telefonni yonidagiga bering, u topadi 📱", "Bu yerda kalla ham, miyya ham yo'q. Faqat ishonch bor 😅", "Hatto Google ham bu yerda yordam berolmaydi 🔍", "Sizni ilmiy tadqiqotga olish kerak — fenomen! 🔬", "Xato qilish bo'yicha olimpiadaga yuboramiz 🥇"],
          ["To'qqizta! Domla allaqachon tinchlantiruvchi choy ichyapti 🍵", "Siz «xatolar ustasi» unvoniga juda yaqinsiz 🎖", "Bilim sizni izlayapti, siz esa yashirinyapsiz 🙈", "Endi to'g'ri topsangiz, butun sinf o'rnidan turib qarsak chaladi 👏", "Savollar bayram qilyapti: «Bizni hech kim topolmaydi!» 🎉", "Miyya: «Men bu o'yinda qatnashmayman» 🙅", "Kalla ichida shamol, tashqarisida — bo'ron 🌪", "Xato qilishda sizga teng keladigani yo'q! 🏆"],
          ["Rekord! Bunaqa natijani hali ko'rmagandim 🏆", "Endi siz xato qilmayapsiz — xato sizni qilyapti.", "Qolgan bitta yo'l — to'g'ri javob. Bir sinab ko'ring!", "Bu darajadagi xatoni muzeyga qo'yish kerak 🏛", "Kalla — bor. Miyya — ta'tilda. Omad — kasal 🤒", "Domla jurnalga baho emas, «🤦» qo'ydi", "Sizga alohida unvon o'ylab topdik: «Xatoshunos» 🎓", "Bilim bilan aloqa uzildi. Qayta ulanmoqda… 🔌", "«Rahmat, siz bilan o'ynash juda oson!» — savollar nomidan 😈", "Bunaqa natija bilan ham sinfda eng mashhur bo'lsa bo'ladi 😎", "Kalla, miyya, omad — hammasi chatdan chiqib ketdi 🚪", "Keyingisini ko'z yumib yeching — balki ko'proq to'g'ri chiqar 🙈"],
        ],
        right: [
          ["Ana! Kalla ishlayapti 🧠✅", "To'g'ri! Bugun miyya uyg'oq ☀️", "Barakalla, birinchi g'alaba!", "Topdingiz! Domla mamnun 🙂", "Ura, kalla joyida! 🎯", "Mana bu boshqa gap! 👌"],
          ["Ikkita ketma-ket! Tasodif emas 😎", "Miyya qizib kelyapti 🔥", "Ikki — bu omad emas, bilim!", "Davom eting, yaxshi ketyapti!", "Ikkita! Shpargalka cho'ntakdami? 😏", "Miyya isinyapti — ehtiyot bo'ling, kuyib qolmasin 🔥"],
          ["Uchta! Kalla — kalla-da! 🧠", "Isinib oldingiz 🔥🔥", "Uchtasi ham to'g'ri — gap yo'q!", "Miyya turbo rejimda 🚀", "Uchta! Domla sizga ko'z tikdi 👀", "Ketma-ketlik tasodif emas — bu kalla! 🧠"],
          ["To'rtta! Kim sizga bunaqa o'rgatdi? 😏", "Miyya-ku, miyya! 🧠✨", "Savollar sizdan qochib qolyapti 🏃", "Sizni to'xtatib bo'lmaydi!", "To'rtta! Sinfdoshlar sizga havas qilyapti 😎", "Bu tezlikda domla ishsiz qoladi 😅"],
          ["Beshta! Domla, bu yerda daho bor 🎓", "Miyya: «Yana bering!» 💪", "Kitobni yod olgansiz shekilli 📖", "Bu kalla emas — kompyuter 💻", "Beshta! Kalla — oltin, miyya — brilliant 💎", "Beshinchi! Sizni klonlash kerak 🧬"],
          ["Oltita! Shpargalka qayerda? 🔍😏", "Ibn Sino sizdan faxrlanardi 🩺", "Bu darajada bilish taqiqlanishi kerak 🚨", "Miyya: «Juda oson-ku» 😴", "Oltita! Darslik sizdan avtograf so'radi ✍️", "Sizni ko'rib savollar titrayapti 🥶"],
          ["Yettita! Siz savolga emas, savol sizga javob beryapti 🎓", "Sinf, qarang — bu professor!", "Domla o'rnini bo'shatib qo'ysinmi? 😏", "Miyya 200% quvvatda 🔋🔋", "Yettita! Sinfda professor yashirinib o'tiribdi 🕵️", "Miyya: «Qiyinroq savol bering!» 😤"],
          ["Afsona! Bu ketma-ketlik tarixga kiradi 🏆", "To'xtatib bo'lmaydi! 🚀", "Savollar sizdan arz qilib ketdi 😅", "Bu yerda kalla emas — butun bir kutubxona 📚", "Biz sizga yetolmayapmiz! 🏃💨", "Siz bilan o'ynash adolatsiz-ku! 😤", "Miyya — oltin, kalla — olmos 💎", "Domla, bunga alohida baho kerak! 🏅", "Ensiklopediya sizdan maslahat so'rayapti 📘", "Bu ketma-ketlik bilan diplomni hozir beraversa bo'ladi 🎓"],
        ],
        comeback: ["Voy-bo', kalla bor ekan-ku! 🎉", "Miyya yuklandi ✅ 100%", "Tirildi! 🧠⚡", "Ana endi gap boshqa! Kalla joyiga keldi.", "Ana! Miyya Wi-Fi'ga ulandi 📶", "Kalla ishladi! Tarixiy lahza — suratga oling 📸"],
        comebackBig: ["Mo''jiza! Tibbiyot bunday holatni tushuntirolmaydi 🩺", "Miyya ta'tildan qaytdi! Xush kelibsiz 🧳", "Shuncha xatodan keyin to'g'ri javob — qahramonlik!", "Kutganmidik? Yo'q. Lekin xursandmiz! 🙌", "Hamma qarsak! Kalla qaytib keldi 👏", "Qarang-a, miyya ta'tildan muddatidan oldin qaytibdi 🧳"],
        titles: [
          { title: ["Professor", "Akademik", "Daho", "Ensiklopediya"], lines: ["Sizga savol emas, kafedra kerak 🎓", "Bugun savollar sizdan qo'rqib turdi.", "Xatosiz! Kalla — oltin, miyya — brilliant 💎", "Domla o'rnini bo'shatib qo'ysinmi? 😏", "Sizni ko'rib darslik ham o'zini tekshirib chiqdi 📖", "Bitta ham xato yo'q. Shpargalka qayerda? 🔍😏", "Bugungi o'yinning GOAT'i — siz 🐐", "Miyyangizni klonlash uchun navbat ochildi 🧬", "Ibn Sino sizni shogirdlikka olardi 🩺", "Bu natija bilan to'g'ridan-to'g'ri imtihonga kiraversa bo'ladi 🏅"] },
          { title: ["Kalla", "Bilag'on", "Deyarli professor", "Aqlli bosh"], lines: ["Kalla bor, ozgina chang bosgan.", "Deyarli mukammal. Deyarli 😉", "Bir-ikki xato — bu shunchaki kamtarlik.", "Miyya ishladi, faqat bir-ikki marta esnadi 🥱", "Professorlikka bir qadam qoldi — u ham xato edi 😏", "Juda yaxshi! Lekin «juda» va «mukammal» orasida masofa bor 📏", "Kalla zo'r ishladi, faqat ba'zan tanaffusga chiqdi ☕", "Bir-ikki xatoni domla ko'rmagandek bo'ladi 🙈", "Kuchli natija! Keyingi safar xatosiz bo'lsin 💪", "Miyya 90% quvvatda — zaryadlashni unutmang 🔋"] },
          { title: ["Yarim kalla", "50/50", "O'rta miyona", "Omadli taxminchi"], lines: ["Yarmi ishladi, yarmi dam oldi.", "Kallaning yarmi darsda, yarmi tushlikda edi 🍲", "Yomon emas, lekin domla xursand emas 🙂", "Miyya 50% quvvatda ishladi 🔋", "Bilimning yarmi bor — qolgan yarmi darslikda kutyapti 📚", "Tanga tashlab ham shunday natija chiqarsa bo'lardi 🪙", "Ba'zan daho, ba'zan… boshqa narsa 🎭", "O'rtacha natija — o'rtacha uyqu, o'rtacha kofe ☕", "Bugun miyya «eco rejim»da ishladi 🌱", "Yarim yo'lni bosib o'tdingiz — qolgani darslikda 🗺"] },
          { title: ["Bo'sh kalla", "Shamol kalla", "Aks-sado", "Kartoshka 🥔"], lines: ["Shamol o'tsa hushtak chaladi 🌬", "Kallada aks-sado yuribdi… 📢", "Bugun miyya «parvoz rejimi»da edi ✈️", "Kitobni ochib ko'rish vaqti keldi 📚", "Kallada bo'sh joy ko'p — yangi bilim uchun ajoyib 😅", "Miyya: «Men bugun kelmadim, hisobga olmang» 🚪", "Javoblar to'g'ri bo'lmadi, lekin ishonch zo'r edi 💪", "Darslik sizni sog'indi — qaytib boring 📖", "Bu natija bilan ham sinfda eng quvnoq odam bo'lsa bo'ladi 😎", "Keyingi safar kofe ichib keling ☕☕"] },
          { title: ["Miyya ta'tilda", "Miyya offline", "Xatoshunos", "Bilim turisti"], lines: ["Qaytib kelganda xabar beramiz 🏖", "Miyya: «Bandman, keyinroq qo'ng'iroq qiling» 📵", "Bugun hatto omad ham sizni tashlab ketdi 🍀", "Keyingi safar miyyani ham olib keling, iltimos 🧠🙏", "Siz test yechmadingiz — test sizni yechdi 🧩", "Bu darajadagi natijani muzeyga qo'yish kerak 🏛", "Bilim bilan aloqa uzildi. Qayta ulanish: ertaga ⏳", "Domla jurnalga baho emas, «🤦» qo'ydi", "Taslim bo'lmang — pastdan faqat yuqoriga yo'l bor 📈", "«Rahmat, siz bilan o'ynash oson edi!» — savollar nomidan 😈"] },
        ],
        classBad: ['Sinf, kalla bormi, kalla?! 🧠', 'Butun sinf miyya ta\'tilga chiqibdi 🏖', 'Domla, bular bilan ishlash uchun sizga medal kerak 🏅', 'Hisob: savol 1 — sinf 0 ⚽'],
        classAll: ['Bugun hamma kallasini olib kelibdi! 🧠', 'Butun sinf — bitta miya!', 'Hammasi to\'g\'ri! Sinf dahshat 🔥', 'Savol yutqazdi, sinf yutdi! 🏆'],
        classSolo: ['{name} — bugungi yolg\'iz qahramon! 🦸', 'Butun sinfdan faqat {name} kallasini ishlatdi 🧠', '{name}, sinfni qutqarib qoldingiz!', 'Rahmat {name}, sinf sharafini saqladingiz 🏅'],
        classGood: ["Sinf yaxshi ketyapti — STONKS 📈", "Ko'pchilik topdi! Domla jilmaydi 🙂", "Kallalar ishlayapti, sinf! 🧠", "Yaxshi! Bir nechta kalla hali yuklanmoqda ⏳", "Sinfning aksariyati — daho, qolganlari — yo'lda 🚶", "Zo'r! Faqat bir nechtasi «Wi-Fi»siz qoldi 📶"],
        classMid: ["Sinf ikkiga bo'lindi: bilganlar va «taxminchilar» 🎲", "50/50… Sinf tanga tashladimi? 🪙", "Yarim sinf bildi, yarmi o'yladi 🤔", "Yarim kalla — yarim muvaffaqiyat 🧠½", "Sinf bugun «eco rejim»da 🌱", "Hmm… Domla qoshini ko'tardi 🤨"],
        classWeak: ["Ko'pchilik adashdi… Kalla bormi, sinf? 🧠", "Sinf, bu savolni ko'pchilik bilmadi 😬", "NOT STONKS 📉 — qayta takrorlaymiz", "Miyyalar hali isinmagan shekilli 🥶", "Bir nechta qahramon bor, qolganlar — tomoshabin 🍿", "Domla: «Buni o'tgan darsda aytgandim-ku…» 😩"],
        classNone: ["Hech kim topmadi! Savol g'alaba qildi 🏆", "Nol! Butun sinf bir ovozdan adashdi 🎯❌", "Press F — sinf bilimiga hurmat 🫡", "Savol: 1, Sinf: 0. O'yin tugadi ⚽", "Domla: 💀", "Bu savolni hatto domla ham qaytadan o'qib ko'rdi 🧐"],
        podiumTop: ["Bugungi sinf — GOAT 🐐 Domla faxrlanadi!", "Sinf a'lo o'ynadi! Kallalar joyida 🧠✨", "Bu sinf bilan imtihondan qo'rqmasa bo'ladi 🏅"],
        podiumMid: ["Yaxshi o'yin! Lekin miyyalarni yana bir zaryadlash kerak 🔋", "O'rtacha natija — keyingi safar yanada kuchliroq! 💪", "Yarim sinf professor, yarmi — stajyor 😄"],
        podiumLow: ["Sinf, darslikni ochish vaqti keldi 📚", "Bugun savollar yutdi. Revansh — keyingi darsda! ⚔️", "Domla tinchlantiruvchi choy ichib oldi 🍵 Takrorlaymiz!"],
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
        classGood: ["Ajoyib! Ko'pchilik to'g'ri topdi 👏", "Sinf zo'r ketyapti!", "Yaxshi natija, davom etamiz!", "Barakalla, sinf! 🌟"],
        classMid: ["Yarim sinf to'g'ri topdi — muhokama qilamiz 🤔", "Yaxshi urinish! Keling, tahlil qilamiz.", "Bu savol o'rtacha qiyin bo'ldi.", "Fikrlar bo'lindi — qiziq savol ekan!"],
        classWeak: ["Ko'pchilikka qiyin bo'ldi — tushuntirib o'tamiz.", "Bu mavzuni takrorlaymiz 📚", "Qiyin savol! Birga ko'rib chiqaylik.", "Hechqisi yo'q, bu mavzu muhim — qaytamiz."],
        classNone: ["Hech kim topmadi — demak, bu savolni albatta tahlil qilamiz 🤔", "Juda qiyin savol bo'ldi!", "Bu savolni birga yechamiz.", "Hammaga qiyin bo'ldi — muhokama vaqti."],
        podiumTop: ["Ajoyib o'yin, sinf! 🎉", "Juda yaxshi natija! Barakalla 👏", "Sinf bugun a'lo darajada!"],
        podiumMid: ["Yaxshi o'yin! Davom etamiz 💪", "Yaxshi natija — keyingi safar yanada yaxshi bo'ladi!", "Zo'r harakat, sinf!"],
        podiumLow: ["Bu mavzuni takrorlab, qayta o'ynaymiz 📚", "Qiyin o'yin bo'ldi — keyingisi osonroq!", "Taslim bo'lmaymiz, sinf! 💪"],
      },
    },
    ru: {
      spicy: {
        wrong: [
          ['Ладно-ладно, это была разминка.', 'Первая ошибка — бесплатно. Дальше платно 😏', 'Хм… это не считается, это тренировка.', 'Не ошибается тот, кто ничего не делает.', "Торопились? Вопрос не убежит 🐢", "Палец быстрее мозга 🏃‍♂️🧠"],
          ['Опять? Наденьте очки 🤓', 'Второй раз! Это уже не случайность…', 'Вы вообще читали вопрос? 👀', 'Два раза подряд… Подозрительно 🤨', "Вчера не выспались? 😴", "Жмёте варианты с закрытыми глазами? 🙈"],
          ['Голова есть, голова?! 🧠', 'Голова вообще на месте? Проверьте 🤔', 'Третий раз! Где голова, где?!', 'Пора включать голову! 🔧', "Голова есть, а Wi-Fi в ней нет 📶❌", "Позвонил голове — абонент выключен 📵"],
          ['Мозги есть, мозги?! 🧠❓', 'Мозги с собой или дома остались? 🏠', 'Включите мозг, он выключен! 🔌', 'Четвёртая! Мозг, вернись! 📢', "Мозг есть, но в режиме ожидания 💤", "Мозг на зарядке — 0% 🔋"],
          ['Кажется, мозг забыли дома 🧠❌', 'Мозг ушёл в отпуск, не предупредив 🏖', 'Пять! Это уже талант 🎭', 'В голове надпись «загрузка…» ⏳', "Пятая ошибка — не пятёрка, увы 😬", "Мозг объявлен в розыск. Нашедшему — награда! 🔎"],
          ['Даже мой калькулятор бы угадал 🧮', 'Подбросили бы монетку — было бы лучше 🪙', 'Даже угадать не получается? 🎯', 'Мозг: «Абонент временно недоступен» 📵', "Шесть! Даже статистика обиделась 📉", "Кот на вашем месте ошибся бы реже 🐈"],
          ['Попросите учителя сделать вам отдельный тест — на пустом листе 📄', 'Знания от вас убегают 🏃', 'Чтобы так ошибаться, тоже нужны знания!', 'Учебник при виде вас захлопывается 📕', "Седьмая! Учитель поседел 👴", "Не вы решаете тест — тест решает вас 🧩"],
          ['Рекорд! Такой серии я ещё не видел 🏆', 'Отдайте телефон соседу, он угадает 📱', 'Теперь не вы ошибаетесь — ошибка ошибается вами.', 'Ни головы, ни мозгов. Только уверенность 😅', 'Вы близки к званию «мастер ошибок» 🎖', 'Тут даже Google не поможет 🔍', 'Знания ищут вас, а вы прячетесь 🙈', 'Остался один путь — правильный ответ. Попробуйте!', "Это уже стоит в музей 🏛", "«Спасибо, с вами легко!» — от имени вопросов 😈"],
        ],
        right: [
          ['Вот! Голова работает 🧠✅', 'Верно! Сегодня мозг проснулся ☀️', 'Браво, первая победа!', 'Угадали! Учитель доволен 🙂', "Ура, голова на месте! 🎯", "Вот это другое дело! 👌"],
          ['Два подряд! Не случайность 😎', 'Мозг разогревается 🔥', 'Два — это не удача, это знания!', 'Продолжайте, хорошо идёт!', "Два! Шпаргалка в кармане? 😏", "Мозг греется — осторожно, не перегрейте 🔥"],
          ['Три! Вот это голова! 🧠', 'Разогрелись 🔥🔥', 'Все три верно — без вопросов!', 'Мозг в турбо-режиме 🚀', "Три! Учитель на вас смотрит 👀", "Серия — это не случайность, это голова! 🧠"],
          ['Четыре! Кто вас так научил? 😏', 'Вот это мозг! 🧠✨', 'Вопросы от вас убегают 🏃', 'Вас не остановить!', "Четыре! Одноклассники завидуют 😎", "С такой скоростью учитель останется без работы 😅"],
          ['Пять! Учитель, тут гений 🎓', 'Мозг: «Давайте ещё!» 💪', 'Похоже, учебник выучен наизусть 📖', 'Это не голова — это компьютер 💻', "Пять! Голова — золото, мозг — бриллиант 💎", "Пятый! Вас пора клонировать 🧬"],
          ['Шесть! Где шпаргалка? 🔍😏', 'Ибн Сина гордился бы вами 🩺', 'Так знать должно быть запрещено 🚨', 'Мозг: «Слишком легко» 😴', "Шесть! Учебник просит автограф ✍️", "Вопросы дрожат от страха 🥶"],
          ['Семь! Это уже вопросы отвечают вам 🎓', 'Класс, смотрите — профессор!', 'Учителю освободить место? 😏', 'Мозг на 200% 🔋🔋', "Семь! Тут прячется профессор 🕵️", "Мозг: «Дайте вопрос посложнее!» 😤"],
          ['Легенда! Эта серия войдёт в историю 🏆', 'Не остановить! 🚀', 'Вопросы пошли на вас жаловаться 😅', 'Это не голова — целая библиотека 📚', 'Мы за вами не успеваем! 🏃💨', 'Играть с вами нечестно! 😤', 'Мозг — золото, голова — бриллиант 💎', 'Учитель, тут нужна отдельная оценка! 🏅', "Энциклопедия спрашивает у вас совета 📘", "С такой серией диплом можно выдавать сразу 🎓"],
        ],
        comeback: ['Ого, голова-то есть! 🎉', 'Мозг загружен ✅ 100%', 'Ожил! 🧠⚡', 'Вот это другое дело! Голова на месте.', "Мозг подключился к Wi-Fi 📶", "Голова заработала! Исторический момент 📸"],
        comebackBig: ['Чудо! Медицина такого не объяснит 🩺', 'Мозг вернулся из отпуска! С возвращением 🧳', 'Правильный ответ после стольких ошибок — героизм!', 'Ждали? Нет. Но рады! 🙌', "Все аплодируют! Голова вернулась 👏", "Мозг вернулся из отпуска досрочно 🧳"],
        titles: [
          { title: ["Профессор", "Академик", "Гений"], lines: ["Вам не вопросы нужны, а кафедра 🎓", "Сегодня вопросы вас боялись.", "Без ошибок! Голова — золото, мозг — бриллиант 💎", "Учителю освободить место? 😏", "Ни одной ошибки. Где шпаргалка? 🔍😏", "GOAT сегодняшней игры — вы 🐐"] },
          { title: ["Голова", "Почти профессор", "Умник"], lines: ["Голова есть, немного запылилась.", "Почти идеально. Почти 😉", "Пара ошибок — это просто скромность.", "Мозг работал, лишь пару раз зевнул 🥱", "До профессора один шаг — и он был ошибкой 😏", "Мозг на 90% — не забудьте зарядить 🔋"] },
          { title: ["Полголовы", "50/50", "Везучий угадыватель"], lines: ["Половина работала, половина отдыхала.", "Полголовы на уроке, полголовы на обеде 🍲", "Неплохо, но учитель не в восторге 🙂", "Мозг работал на 50% 🔋", "Монетка дала бы такой же результат 🪙", "Сегодня мозг был в эко-режиме 🌱"] },
          { title: ["Пустая голова", "Эхо", "Картошка 🥔"], lines: ["Ветер дует — свистит 🌬", "В голове эхо… 📢", "Сегодня мозг был в «режиме полёта» ✈️", "Пора открыть учебник 📚", "Мозг: «Меня сегодня не было, не считайте» 🚪", "В следующий раз приходите с кофе ☕☕"] },
          { title: ["Мозг в отпуске", "Мозг офлайн", "Ошибковед"], lines: ["Сообщим, когда вернётся 🏖", "Мозг: «Занят, перезвоните позже» 📵", "Сегодня даже удача от вас ушла 🍀", "В следующий раз возьмите мозг с собой 🧠🙏", "Не вы решили тест — тест решил вас 🧩", "Не сдавайтесь — снизу только вверх 📈"] },
        ],
        classBad: ['Класс, голова есть, голова?! 🧠', 'Весь класс ушёл в мозговой отпуск 🏖', 'Учителю за работу с вами нужна медаль 🏅', 'Счёт: вопрос 1 — класс 0 ⚽'],
        classAll: ['Сегодня все взяли голову с собой! 🧠', 'Весь класс — один мозг!', 'Всё верно! Класс — огонь 🔥', 'Вопрос проиграл, класс выиграл! 🏆'],
        classSolo: ['{name} — сегодняшний одинокий герой! 🦸', 'Из всего класса только {name} включил(а) голову 🧠', '{name}, вы спасли класс!', 'Спасибо, {name}, честь класса спасена 🏅'],
        classGood: ["Класс молодец — STONKS 📈", "Большинство угадали! Учитель улыбается 🙂", "Головы работают, класс! 🧠", "Отлично! Пара голов ещё загружается ⏳"],
        classMid: ["Класс разделился: знающие и «угадыватели» 🎲", "50/50… Класс подбросил монетку? 🪙", "Половина знала, половина думала 🤔", "Хм… Учитель поднял бровь 🤨"],
        classWeak: ["Большинство ошиблись… Голова есть, класс? 🧠", "NOT STONKS 📉 — повторим", "Мозги ещё не разогрелись 🥶", "Учитель: «Я же говорил это на прошлом уроке…» 😩"],
        classNone: ["Никто не угадал! Вопрос победил 🏆", "Ноль! Весь класс единогласно ошибся 🎯❌", "Press F — в память о знаниях класса 🫡", "Вопрос: 1, Класс: 0 ⚽"],
        podiumTop: ["Сегодня класс — GOAT 🐐", "Класс сыграл отлично! 🧠✨", "С таким классом экзамен не страшен 🏅"],
        podiumMid: ["Хорошая игра! Но мозги надо ещё подзарядить 🔋", "Средний результат — в следующий раз сильнее! 💪", "Полкласса профессора, полкласса стажёры 😄"],
        podiumLow: ["Класс, пора открыть учебник 📚", "Сегодня победили вопросы. Реванш — на следующем уроке! ⚔️", "Учитель выпил успокаивающий чай 🍵 Повторяем!"],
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
        classGood: ["Отлично! Большинство ответили верно 👏", "Класс идёт отлично!", "Хороший результат!", "Браво, класс! 🌟"],
        classMid: ["Половина класса ответила верно — обсудим 🤔", "Хорошая попытка! Разберём.", "Мнения разделились — интересный вопрос!", "Вопрос средней сложности."],
        classWeak: ["Многим было трудно — объясним.", "Повторим эту тему 📚", "Трудный вопрос! Разберём вместе.", "Ничего, тема важная — вернёмся к ней."],
        classNone: ["Никто не ответил — обязательно разберём 🤔", "Очень трудный вопрос!", "Решим этот вопрос вместе.", "Всем было трудно — время обсудить."],
        podiumTop: ["Отличная игра, класс! 🎉", "Прекрасный результат! 👏", "Класс сегодня на высоте!"],
        podiumMid: ["Хорошая игра! Продолжаем 💪", "Хороший результат — дальше лучше!", "Отличные старания, класс!"],
        podiumLow: ["Повторим тему и сыграем ещё раз 📚", "Трудная игра — следующая будет легче!", "Не сдаёмся, класс! 💪"],
      },
    },
    en: {
      spicy: {
        wrong: [
          ['Fine, fine — that was a warm-up.', 'First mistake is free. The rest cost extra 😏', "Hmm… that one doesn't count, it was practice.", 'Only people who do nothing make no mistakes.', "Rushing? The question won't run away 🐢", "Your finger was faster than your brain 🏃‍♂️🧠"],
          ['Again? Put your glasses on 🤓', "Twice! That's no accident anymore…", 'Did you even read the question? 👀', 'Two in a row… Suspicious 🤨', "Didn't sleep well last night? 😴", "Picking answers with your eyes closed? 🙈"],
          ['Hello? Anybody home up there?! 🧠', 'Is your head even switched on? Check it 🤔', 'Three! Where is your head?!', 'Time to use your head! 🔧', "There's a head, but no Wi-Fi in it 📶❌", "I called your head — it's switched off 📵"],
          ['Got a brain? A brain?! 🧠❓', 'Did the brain come along, or stay home? 🏠', "Switch your brain on, it's off! 🔌", 'Four! Brain, come back! 📢', "The brain is there, but in standby mode 💤", "Brain needs charging — 0% 🔋"],
          ['Looks like you left your brain at home 🧠❌', 'Your brain went on holiday without telling you 🏖', "Five! Now that's a talent 🎭", 'Your head says “loading…” ⏳', "Fifth mistake — and not a high five 😬", "Missing: one brain. Reward if found! 🔎"],
          ['Even my calculator would get this 🧮', 'Flipping a coin would do better 🪙', "Can't even guess right? 🎯", 'Brain: “The number you dialled is unavailable” 📵', "Six! Even the statistics are upset 📉", "A cat in your seat would make fewer mistakes 🐈"],
          ['Ask your teacher for a special test — a blank page 📄', 'Knowledge is running away from you 🏃', 'Getting this many wrong takes skill too!', 'Textbooks slam shut when they see you 📕', "Seven! The teacher just went grey 👴", "You're not solving the test — the test is solving you 🧩"],
          ["Record! I've never seen a streak like this 🏆", 'Hand your phone to your neighbour 📱', "You're not making mistakes — the mistakes are making you.", 'No head, no brain. Just confidence 😅', "You're close to the title “Master of Mistakes” 🎖", "Even Google can't help here 🔍", 'Knowledge is looking for you, and you keep hiding 🙈', 'Only one way left — the right answer. Try it!', "This one belongs in a museum 🏛", "“Thanks, you're so easy to beat!” — the questions 😈"],
        ],
        right: [
          ['There it is! The head works 🧠✅', 'Correct! The brain woke up today ☀️', 'Bravo, first win!', 'Got it! The teacher approves 🙂', "Yes! The head is in place 🎯", "Now we're talking! 👌"],
          ['Two in a row! Not luck 😎', 'The brain is warming up 🔥', "Two isn't luck — it's knowledge!", 'Keep going, looking good!', "Two! Cheat sheet in your pocket? 😏", "The brain is heating up — careful, don't burn it 🔥"],
          ["Three! Now that's a head! 🧠", "You're on fire 🔥🔥", 'All three right — no doubt!', 'Brain in turbo mode 🚀', "Three! The teacher is watching you 👀", "A streak isn't luck — it's brains! 🧠"],
          ['Four! Who taught you this? 😏', 'What a brain! 🧠✨', 'The questions are running from you 🏃', "You can't be stopped!", "Four! Your classmates are jealous 😎", "At this speed the teacher will be out of a job 😅"],
          ["Five! Teacher, there's a genius here 🎓", 'Brain: “More, please!” 💪', 'Looks like you memorised the textbook 📖', "That's not a head — that's a computer 💻", "Five! Golden head, diamond brain 💎", "Five! Someone clone this student 🧬"],
          ['Six! Where is the cheat sheet? 🔍😏', 'Ibn Sina would be proud 🩺', 'Knowing this much should be illegal 🚨', 'Brain: “Too easy” 😴', "Six! The textbook wants your autograph ✍️", "The questions are shaking with fear 🥶"],
          ["Seven! The questions are answering to you now 🎓", "Class, look — it's a professor!", 'Should the teacher step aside? 😏', 'Brain at 200% 🔋🔋', "Seven! A professor is hiding in this class 🕵️", "Brain: “Give me something harder!” 😤"],
          ['Legend! This streak goes down in history 🏆', 'Unstoppable! 🚀', 'The questions filed a complaint about you 😅', "That's not a head — it's a whole library 📚", "We can't keep up with you! 🏃💨", 'Playing against you is unfair! 😤', 'Golden brain, diamond head 💎', 'Teacher, this deserves a separate grade! 🏅', "The encyclopedia is asking you for advice 📘", "With this streak, just hand over the diploma 🎓"],
        ],
        comeback: ['Whoa, there IS a brain in there! 🎉', 'Brain loaded ✅ 100%', "It's alive! 🧠⚡", "Now we're talking! The head is back.", "The brain just connected to Wi-Fi 📶", "The head works! Historic moment — take a photo 📸"],
        comebackBig: ["A miracle! Medicine can't explain this 🩺", 'The brain is back from holiday! Welcome 🧳', 'A right answer after all that — heroic!', 'Did we expect it? No. Are we glad? Yes! 🙌', "Applause! The head is back 👏", "The brain came back from holiday early 🧳"],
        titles: [
          { title: ["Professor", "Academic", "Genius"], lines: ["You don't need questions, you need a department 🎓", "Today the questions were scared of you.", "No mistakes! A golden head, a diamond brain 💎", "Should the teacher step aside? 😏", "Not one mistake. Where's the cheat sheet? 🔍😏", "Today's GOAT is you 🐐"] },
          { title: ["Big Brain", "Almost Professor", "Smarty"], lines: ["The brain is there, just a bit dusty.", "Almost perfect. Almost 😉", "A mistake or two is just modesty.", "The brain worked, it only yawned a couple of times 🥱", "One step from professor — and it was a mistake 😏", "Brain at 90% — don't forget to charge 🔋"] },
          { title: ["Half a Brain", "50/50", "Lucky Guesser"], lines: ["Half of it worked, half of it rested.", "Half the head in class, half at lunch 🍲", "Not bad, but the teacher isn't thrilled 🙂", "Brain running at 50% 🔋", "A coin flip would get the same score 🪙", "The brain was in eco mode today 🌱"] },
          { title: ["Empty Head", "Echo", "Potato 🥔"], lines: ["The wind whistles straight through 🌬", "There's an echo in there… 📢", "The brain was in airplane mode today ✈️", "Time to open the textbook 📚", "Brain: “I wasn't here today, don't count it” 🚪", "Next time, bring coffee ☕☕"] },
          { title: ["Brain on Holiday", "Brain Offline", "Mistake Expert"], lines: ["We'll let you know when it's back 🏖", "Brain: “Busy, call back later” 📵", "Even luck left you today 🍀", "Next time, please bring the brain 🧠🙏", "You didn't solve the test — the test solved you 🧩", "Don't give up — from here it's only up 📈"] },
        ],
        classBad: ['Class, anybody home?! 🧠', 'The whole class went on brain holiday 🏖', 'Teacher, you deserve a medal for this class 🏅', 'Score: question 1 — class 0 ⚽'],
        classAll: ['Everyone brought their brain today! 🧠', 'The whole class — one brain!', 'All correct! This class is on fire 🔥', 'The question lost, the class won! 🏆'],
        classSolo: ["{name} — today's lone hero! 🦸", 'Out of the whole class, only {name} used their head 🧠', '{name}, you saved the class!', "Thanks, {name}, the class's honour is saved 🏅"],
        classGood: ["The class is doing great — STONKS 📈", "Most of you got it! The teacher smiles 🙂", "Brains are working, class! 🧠", "Nice! A few brains are still loading ⏳"],
        classMid: ["The class split: knowers and guessers 🎲", "50/50… Did the class flip a coin? 🪙", "Half knew it, half thought about it 🤔", "Hmm… the teacher raised an eyebrow 🤨"],
        classWeak: ["Most got it wrong… Anybody home, class? 🧠", "NOT STONKS 📉 — let's review", "The brains haven't warmed up yet 🥶", "Teacher: “I said this last lesson…” 😩"],
        classNone: ["Nobody got it! The question wins 🏆", "Zero! The whole class was wrong together 🎯❌", "Press F for the class's knowledge 🫡", "Question: 1, Class: 0 ⚽"],
        podiumTop: ["Today's class is the GOAT 🐐", "The class played brilliantly! 🧠✨", "With this class, exams are nothing to fear 🏅"],
        podiumMid: ["Good game! But the brains need another charge 🔋", "An average result — stronger next time! 💪", "Half the class professors, half interns 😄"],
        podiumLow: ["Class, time to open the textbook 📚", "The questions won today. Rematch next lesson! ⚔️", "The teacher needed a calming tea 🍵 Let's review!"],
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
        classGood: ["Excellent! Most answered correctly 👏", "The class is doing great!", "Good result!", "Bravo, class! 🌟"],
        classMid: ["Half the class got it — let's discuss 🤔", "Good try! Let's go over it.", "Opinions split — interesting question!", "A medium-difficulty one."],
        classWeak: ["This was hard for many — let's explain.", "We'll review this topic 📚", "A tough one! Let's go through it together.", "No worries, it's an important topic — we'll return to it."],
        classNone: ["Nobody got it — we'll definitely go over it 🤔", "A very hard question!", "Let's solve this one together.", "Hard for everyone — time to discuss."],
        podiumTop: ["Great game, class! 🎉", "An excellent result! 👏", "The class was brilliant today!"],
        podiumMid: ["Good game! Let's keep going 💪", "Good result — even better next time!", "Great effort, class!"],
        podiumLow: ["Let's review the topic and play again 📚", "A tough game — the next one will be easier!", "We don't give up, class! 💪"],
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

  // n-xato uchun gap (o'yindagi jami xatolar soni bo'yicha — to'g'ri javobdan keyin ham daraja tushmaydi)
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
    const title = Array.isArray(tt.title) ? bagPick(`${lang()}.${level}.tt${i}`, tt.title) : tt.title;
    return { title, line: bagPick(`${lang()}.${level}.t${i}`, tt.lines), tier: i };
  }
  // Katta ekran: butun sinf natijasi
  function classLine(level, kind, vars) {
    if (!level || level === 'off') return null;
    const key = { bad: 'classBad', all: 'classAll', solo: 'classSolo', good: 'classGood', mid: 'classMid', weak: 'classWeak', none: 'classNone', podiumTop: 'podiumTop', podiumMid: 'podiumMid', podiumLow: 'podiumLow' }[kind];
    const list = key && set(level)[key];
    if (!list || !list.length) return null;
    return fill(bagPick(`${lang()}.${level}.${key}`, list), vars);
  }

  window.QUIPS = { wrong, right, comeback, title, classLine, bagPick, _data: Q };
})();
