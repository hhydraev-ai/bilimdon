# Quizaru — jonli viktorina o'yini (avvalgi nomi: Bilimdon)

Boshlovchi katta ekranda savollarni ko'rsatadi, o'yinchilar esa **telefonidan PIN kod bilan** ulanib javob beradi.
Barcha savol turlari va o'yin rejimlari **tekin va cheklovsiz**. Ilova o'zbek, rus va ingliz tillarida.

## Nimalar bor

**11 ta savol turi:** test (2–6 variant, bir nechta to'g'ri javob ham mumkin), to'g'ri/noto'g'ri, javob yozish,
tartiblash, shkala (son tanlash), rasmda belgilash, so'rovnoma, baholash (1–10), so'zlar buluti, ochiq savol, slayd.

**4 ta o'yin rejimi:**
- **Klassik** — hamma bir vaqtda o'ynaydi, tez va to'g'ri javob ko'proq ball oladi.
- **Aniqlik** — tezlik hisobga olinmaydi, har bir to'g'ri javob 1000 ball.
- **Jamoaviy** — o'yinchilar 2–6 jamoaga avtomatik bo'linadi.
- **Mustaqil** — har kim o'z tezligida yechadi va to'g'ri javobni darhol ko'radi (uy vazifasi uchun).

**Yana 4 ta maxsus rejim:**
- **Karvon poygasi** — har to'g'ri javob karvoningizni Ipak yo'li bo'ylab Xivadan Samarqandga yaqinlashtiradi.
- **Omon qolish** — har kimda 3 ta jon; xato javob jonni oladi (hamma xato qilsa — hech kim yo'qotmaydi), oxirgi qolgan g'olib.
- **Ajdarho jangi** — butun sinf birga: to'g'ri javoblar ajdarhoga zarba beradi, eng kuchli jangchi alohida taqdirlanadi.
- **Jamoa xaritasi** — jamoalar Ipak yo'li xaritasidagi 16 ta shaharni egallab, hudud uchun kurashadi.

**Qiziqarli shartlar:** bonus kartalar (×2 ball, 50/50, chaqmoq — eng tez javob, qalqon — xatoda seriya va jon saqlanadi;
har 3 ta ketma-ket to'g'ri javobga yangi karta) va har 3 ta savoldan keyin **sirli sandiq** (bonus ball, karta, jon,
liderdan ball olish yoki o'rin almashish).

**Ko'rinish:** 12 ta hayvon avatari va 8 ta rang, 6 ta jonli fon mavzusi (Klassik, Kosmos, Navro'z, Qish, Sharq naqshi, Dengiz),
viktorinaga o'z fon rasmingiz va logotipingiz, 3 ta haqiqiy fon musiqasi (Sokin, Shiddatli, Sharqona) va tantanali podium kuyi va ovoz balandligi,
konfetti, baraban bilan podium, telefonda tebranish.

**Yana:** QR kod bilan kirish, ikki baravar ball, ketma-ket to'g'ri javob bonusi, variantlarni aralashtirish,
o'yinchini chiqarib yuborish, lobbini qulflash, sahifa yangilansa qayta ulanish, reyting, podium,
natijalarni Excel uchun CSV faylga yuklab olish, viktorinalarni JSON orqali import/eksport, rasm yuklash.

## 1. Kompyuterda ishga tushirish

1. [nodejs.org](https://nodejs.org) saytidan **Node.js** ni o'rnating (LTS versiyasi, 18 yoki undan yangi).
2. Ushbu papkani oching va:
   - **Windows:** `start.bat` faylini ikki marta bosing.
   - **Mac / Linux:** terminalda papkaga kiring va `npm install` so'ng `npm start` yozing.
3. Ekranda ikki manzil chiqadi:
   ```
   Shu kompyuterda:   http://localhost:3000/library
   Telefonlar uchun:  http://192.168.1.25:3000
   ```
4. Kompyuterda birinchi manzilni oching → **Ro'yxatdan o'tish** (o'qituvchi akkaunti) → viktorinani tanlang → **O'ynash** → rejimni tanlang → **Lobbini ochish**.
5. Proyektor yoki katta ekranga chiqaring. O'yinchilar QR kodni skanerlaydi yoki telefon manzilini ochib, PIN kodni kiritadi.

**Muhim:** telefonlar kompyuter bilan **bitta Wi-Fi tarmog'ida** bo'lishi kerak. Windows "Ruxsat berilsinmi?"
deb so'rasa, "Shaxsiy tarmoq" uchun ruxsat bering.

## 2. Internetga joylash (istalgan joydan ulanish uchun)

Shunda o'yinchilar boshqa shahardan ham, mobil internet orqali ham ulana oladi.

**Render.com + Neon (ikkalasi ham tekin):**
1. Ushbu papkani GitHub'ga yuklang.
2. [neon.com](https://neon.com) da tekin baza yarating va **ulanish manzilini** (`postgresql://...`) nusxalang.
   Render'ning tekin serveri uxlaganda diskdagi fayllar o'chadi, shuning uchun viktorinalar bazada saqlanadi.
3. Render'da **New → Blueprint** ni tanlang va repozitoriyni ko'rsating (`render.yaml` tayyor).
4. So'ralganda `DATABASE_URL` (Neon manzili) ni kiriting. O'qituvchilar saytning o'zida ro'yxatdan o'tadi.

Tekin serverda 15 daqiqa hech kim kirmasa, u uxlaydi; keyingi kirishda ~1 daqiqa ichida uyg'onadi.
O'yindan oldin sahifani bir marta ochib qo'ysangiz kifoya.

Railway, Fly.io yoki o'z VPS serveringiz ham bo'ladi: `npm install && npm start`, port `PORT` o'zgaruvchisidan olinadi.

## Sozlamalar (muhit o'zgaruvchilari)

| O'zgaruvchi | Nima qiladi | Standart |
| --- | --- | --- |
| `PORT` | Server porti | `3000` |
| `GEMINI_API_KEY` | Sun'iy intellekt (Google Gemini, tekin darajasi bor): test tuzish va avtomatik tarjima | yo'q (AI o'chiq) |
| `GEMINI_API_KEY_2` … `_5` | Qo'shimcha Gemini kalitlari. Biri kunlik limitga yetganda keyingisiga avtomatik o'tadi (har bir kalit alohida kvotaga ega). `GEMINI_API_KEYS` bilan vergul orqali ham berish mumkin | yo'q |
| `ANTHROPIC_API_KEY` | Gemini o'rniga Claude ishlatish uchun (ixtiyoriy) | yo'q |
| `GEMINI_MODEL` / `ANTHROPIC_MODEL` | Modelni qo'lda tanlash | avtomatik |
| `AI_DAILY_LIMIT` | Bir o'qituvchi uchun kunlik AI so'rovlar soni | `40` |
| `GOOGLE_CLIENT_ID` | "Google bilan kirish" uchun OAuth Client ID | yo'q (tugma ko'rinmaydi) |
| `SESSION_SECRET` | Kirish sessiyalarini imzolash kaliti (berilmasa, avtomatik yaratilib bazada saqlanadi) | avtomatik |
| `PUBLIC_URL` | QR kodda ko'rinadigan manzil, masalan `https://bilimdon.onrender.com` | avtomatik |
| `DATABASE_URL` | PostgreSQL manzili (masalan, Neon). Berilsa, viktorinalar bazada saqlanadi | yo'q (faylda) |
| `DATA_DIR` | Baza bo'lmasa, viktorinalar saqlanadigan papka | `./data` |
| `MAX_PLAYERS` | Bitta o'yindagi eng ko'p o'yinchi | `500` |

## Sun'iy intellekt, tarjima va halol o'yin

- **AI bilan test tuzish:** muharrirda "AI yordamchi" — mavzu, sinf, savollar soni, turlari, qiyinlik va shartlar yoziladi
  yoki darslik matni qo'yiladi; AI savollarni tuzib viktorinaga qo'shadi. Yaroqsiz savollar avtomatik tashlab yuboriladi.
- **Avtomatik tarjima:** viktorina saqlanganda AI uni qolgan ikki tilga (o'zbek/rus/ingliz) tarjima qilib qo'yadi.
  O'quvchi qo'shilayotganda savollar tilini tanlaydi. To'g'ri javob indekslari va tartib barcha tillarda bir xil.
- **Halol o'yin:** savol matnini faqat katta ekranda ko'rsatish (standart), savol paytida ilovadan chiqishni aniqlash
  (bloklash yoki ogohlantirish), telefonda belgilash/nusxalash/uzoq bosib qidirishni o'chirish, ism bilan suv belgisi,
  hisobotda har bir o'quvchining chiqishlar soni. Hech bir sayt telefonning skrinshot tugmasini to'liq taqiqlay olmaydi —
  himoya buni befoyda qilishga qaratilgan.

## Sahifalar

- `/` — bosh sahifa: o'yinchilar uchun **O'yinga qo'shilish**, o'qituvchilar uchun **Kirish / Ro'yxatdan o'tish**
- `/join` — o'yinchi (telefon) sahifasi, QR kod shu yerga olib keladi
- `/login` — o'qituvchi akkaunti; har bir o'qituvchining viktorinalari faqat o'ziga ko'rinadi
- `/library`, `/edit`, `/host` — o'qituvchi kabineti

## Boshqaruv

- **Probel / Enter / →** — keyingi bosqich (boshlovchi ekranida).
- O'yinchi ismini lobbida bosing — o'yindan chiqariladi.
- **⛶** — to'liq ekran, **🔊** — ovozni o'chirish/yoqish.

## Tekshirish

```
npm test
```
13 ta test: ball hisoblash, javoblarni tekshirish va haqiqiy socket orqali boshlovchi + bir nechta o'yinchi bilan
barcha rejimlarda to'liq o'yin.

## Tuzilishi

```
server.js          Express + Socket.IO server, REST API
lib/game.js        O'yin jarayoni: lobby, savollar, ballar, reyting, podium
lib/scoring.js     To'g'ri javobni tekshirish va ball hisoblash
lib/quiz.js        Viktorina ma'lumotlarini tekshirish
lib/store.js       Viktorinalarni data/quizzes.json faylida saqlash
public/            Sahifalar: / (o'yinchi), /library, /edit, /host
```

## Ochiq manbalar

- **3D tasvirlar:** [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) — MIT litsenziyasi (`public/img/3d/LICENSE-fluentui-emoji.txt`).
- **Stikerlar va maskot (Zaru):** Quizaru’ning o‘z SVG chizmalari (`public/js/stickers.js`).
- **Qo‘lyozma shrift:** [Caveat](https://github.com/googlefonts/caveat) — SIL OFL 1.1 (`public/fonts/LICENSE-caveat-OFL.txt`).
- **Shrift:** [Nunito](https://github.com/googlefonts/nunito) — SIL Open Font License 1.1 (`public/fonts/LICENSE-nunito-OFL.txt`).
- **Xarita:** [Natural Earth](https://www.naturalearthdata.com/) chegaralari (jamoat mulki), [world-atlas](https://github.com/topojson/world-atlas) orqali; qayta yaratish: `tools/build-map.js`.
- **Musiqa:** “Tanaffus”, “Qo‘ng‘iroq”, “Sharqona”, “Besh!” — Quizaru’ning o‘z kuylari, `tools/compose_music.py` bilan sintez qilinadi (`public/audio/`). Baraban effekti brauzerda yaratiladi.

Barcha litsenziyalar saytdagi `/credits.html` sahifasida ham ko'rsatilgan.

Litsenziya: MIT.
