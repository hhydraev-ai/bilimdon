# Recon map: Blooket — o'yin rejimlari (Web)

Scope: faqat **o'yin rejimlari** (mexanika, o'yinchi oqimi, ball/iqtisod, vizual tuzilish). Hisob/boshqaruv, blook do'koni, token iqtisodi va jamoat kutubxonasi — scopedan tashqari.
For: foydalanuvchining o'z platformasi **QuizWiz** (bilimdon-yi3s.onrender.com) — mavjud jonli viktorina dvigeli ustiga yangi rejimlar qo'shish.
Date: 2026-12-04

Clean-room eslatma: bu yerda faqat **mexanika va UX** o'rganiladi (ochiq manbalardan). Blooket kodi, assetlari, "Blook" personajlari, rasm/ovozlari va savollar bazasi KO'CHIRILMAYDI. QuizWiz o'z Fluent Emoji (MIT) 3D ikonlari va o'z dizayni bilan ishlaydi.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Rasmiy yordam — rejimlar ko'rinishi | https://help.blooket.com/hc/en-us/articles/31616660563479 | Barcha rejimlarning rasmiy ro'yxati + bir qatorli mexanika |
| 2 | Rasmiy yordam — Classic | https://help.blooket.com/hc/en-us/articles/42154906814999-Game-Overview-Classic | Host boshqaruvi, solo/jamoa, savollar soni |
| 3 | Rasmiy yordam — Gold Quest | https://help.blooket.com/hc/en-us/articles/42100784373655-Game-Overview-Gold-Quest | Sandiq tanlash, take/swap/multiplier, g'olib sharti |
| 4 | Rasmiy yordam — Monster Brawl | https://help.blooket.com/hc/en-us/articles/42500615266967-Game-Overview-Monster-Brawl | XP, daraja, vaqt/kristall maqsadi |
| 5 | Rasmiy yordam — Hostni boshlash | https://help.blooket.com/hc/en-us/articles/15984215236503 | 6 xonali PIN, host sozlamalari |
| 6 | Blooket Wiki — Gold Quest | https://blooket.fandom.com/wiki/Gold_Quest | Sandiq effektlari va ehtimolliklari (mexanika tafsiloti) |
| 7 | Blooket Wiki — Tokens & XP | https://blooket.fandom.com/wiki/Tokens_and_XP | Rejimlar bo'yicha token stavkalari (iqtisod qanday balanslangan) |
| 8 | Easternherald — barcha rejimlar (2026) | https://easternherald.com/2026/08/29/blooket-complete-guide-game-modes-blooks-teacher-features/ | Mustaqil, yangi tahliliy sharh |

## Core loop

Bir xil savol to'plami turli **o'yin rejimlari** ichida o'ynaladi; har bir to'g'ri javob rejimga xos mukofot beradi (tanga, zarba, minora, mijoz, va h.k.), va rejim — ballning o'zi emas — raqobatni belgilaydi. O'qituvchi PIN tarqatadi, o'quvchilar telefondan qo'shiladi, rejim yakunida g'olib/podium ko'rsatiladi.

## Rejimlar katalogi (rasmiy ro'yxat, 1-manba)

**Jonli (hostable):** Battle Royale · Blook Rush · Crypto Hack · Deceptive Dinos · Fishing Frenzy · Gold Quest · Racing · (Plus: Busy Bees, Coco Cabana/Cocoa Cottage, Laser Tag, Mini Mine, Star Grazer)
**Jonli + Solo + Uyga vazifa:** Café · Factory · Monster Brawl · Tower Defense · Tower Defense 2
**Faqat Solo/Uyga vazifa:** Crazy Kingdom · Pirate Pool · Plushie Panic · Study · Zorblitz
**Mavsumiy:** Candy Quest (Xellouin, Gold Quest kabi) · Santa's Workshop · Egg Hunt · Tag or Treat · Shamrock Quest

## Rejim mexanikalari (QuizWiz uchun kerakligi)

| Blooket rejimi | Yadro mexanikasi | Yakun sharti | Steal/ta'sir | QuizWiz holati |
| --- | --- | --- | --- | --- |
| Classic | Tez+to'g'ri javob → ball; liderbord | savollar soni | yo'q | ✅ bor (Klassik) |
| (accuracy) | faqat to'g'rilik, tezlik emas | savollar | yo'q | ✅ bor (Aniqlik) — Blooketda alohida rejim emas, QuizWiz qo'shimchasi |
| Team | jamoalarga bo'linib umumiy ball | savollar | yo'q | ✅ bor (Jamoaviy) |
| Self-paced | o'z tezligida | savollar | yo'q | ✅ bor (Mustaqil) |
| Racing | to'g'ri javob → poygada oldinga | marra/vaqt | power-up | ✅ bor (Karvon poygasi) — o'z san'ati |
| Battle Royale | 1v1/jamoa, oxirgi qolgan yutadi | oxirgi qolgan | chiqarib yuborish | ≈ bor (Omon qolish/jonlar) |
| Monster Brawl / Tower of Doom | XP yig', qobiliyat oshir, jangда omon qol / boss | vaqt yoki maqsad | hujum | ≈ bor (Ajdaho jangi) — kengaytirish mumkin |
| **Gold Quest** | to'g'ri javob → **3 sandiqdan 1 tasini tanlash**; tanga/×2–×3/take 10–25%/SWAP/yo'qotish | vaqt yoki tanga maqsadi | **take & swap** (asosiy jozibasi) | ❌ YO'Q — eng yuqori qiymat |
| **Crypto Hack** | to'g'ri javob → kripto "mining"; raqib himoyasini buzib o'g'irlash (parol tanlash mini-o'yini) | vaqt/maqsad | **steal (parol topish)** | ❌ yo'q |
| **Café** | mijozlarga xizmat; to'g'ri javob zaxirani to'ldiradi; yangilanishlar sotib olish | vaqt/maqsad | yo'q (xotirjam) | ❌ yo'q (solo-do'st iqtisod) |
| **Factory** | to'g'ri javob → blook ochish/yangilash; ular pul ishlab chiqaradi (idle) | vaqt/maqsad | yo'q (yoki jamoa) | ❌ yo'q |
| **Fishing Frenzy** | tez javob → eng katta baliqni tutish; kolleksiya | vaqt | nodir baliq | ❌ yo'q |
| **Blook Rush** | javob bilan boshqalardan blook olish / o'zingnikini himoya qilish | vaqt | olish/himoya | ❌ yo'q |
| Deceptive Dinos | javob → fotoqazilma; "aldoqchi"larni fosh qilish | vaqt/maqsad | sotsial fosh qilish | ❌ yo'q (murakkab) |
| Tower Defense 1/2 | javob → minora qurish/yangilash; to'lqinlarни to'xtatish | to'lqinlar | yo'q | ❌ yo'q (real-time, og'ir) |
| Crazy Kingdom | cheklangan resurs bilan qirollikni boshqarish (solo) | turlar | yo'q | ❌ yo'q (solo) |

## Screens (QuizWiz kontekstida — ekran/panel)

| ID | ekran | qanday ochiladi | maqsad | asosiy komponentlar | holatlar |
| --- | --- | --- | --- | --- | --- |
| S01 | Host lobbisi | /host?quiz=ID → rejim tanlash | PIN, rejim+sozlama, o'yinchilar ro'yxati | PIN, rejim kartalari, o'yinchi avatarlari | bo'sh, to'lgan, boshlanmoqda |
| S02 | O'yinchi qo'shilishi | /join → PIN+ism | sessiyaga kirish | PIN input, ism, avatar | xato PIN, kutish |
| S03 | Savol ekrani (o'yinchi) | o'yin davomida | savolga javob | savol, variantlar, timer, HUD(ball) | javob kutilmoqda, to'g'ri/xato, bloklangan (anti-cheat) |
| S04 | Rejimga xos panel | to'g'ri javobdan keyin | rejim harakati | — | — |
| S04a | **Sandiq tanlovchi** (Gold Quest) | to'g'ri javob | 3 sandiqdan birini tanlash | 3 sandiq, effekt animatsiyasi | tanlanmoqda, natija |
| S04b | **Nishon tanlovchi** (take/swap/steal) | sandiq=take/swap | qaysi o'yinchidan olish | o'yinchilar ro'yxati+ballar | tanlash |
| S04c | **Do'kon/yangilash** (Café/Factory) | istalgan vaqt | upgrade sotib olish | narx kartalari, balans | yetarli/yetarsiz mablag' |
| S04d | **Parol mini-o'yini** (Crypto Hack) | hujum | variantdan parolni topish | parol variantlari | to'g'ri/xato |
| S05 | Host monitor | o'yin davomida | jonli liderbord, savol boshqaruvi | liderbord, keyingi/to'xtat | — |
| S06 | Podium / yakun | o'yin tugashi | g'olib(lar), to'liq hisobot | podium, konfetti, hisobot | — |

## Flows

```
F01 Gold Quest (o'qituvchi + o'quvchilar)
    S01 host lobби (rejim=Gold Quest, yakun: vaqt yoki tanga maqsadi)
    -> S02 o'quvchi qo'shiladi
    -> S03 savol -> to'g'ri -> S04a sandiq tanlash
         -> (take/swap bo'lsa) S04b nishon tanlash
    -> S03 (takrorlanadi) ... -> S06 podium
    happy path: o'quvchi uchun har savol = 1 javob + 1 tanlov (2 tap)
    edge: barcha ball 0, oxirgi soniyada SWAP lider almashadi, nishon o'yindan chiqgan

F02 Café (solo/jonli, iqtisod)
    S01 -> S02 -> S03 javob (zaxira to'ladi) -> mijozga xizmat (avtomatik)
    -> istalgan payt S04c do'kon (espresso/pech/kassa yangilash)
    -> S06 yakun (eng ko'p daromad)
    edge: zaxira tugashi, upgrade uchun mablag' yetmasligi
```

## Components (QuizWiz'da qayta ishlatiladigan)

| komponent | variantlar | holatlar | qayerda |
| --- | --- | --- | --- |
| Savol kartasi + variantlar | 2/4 variant, rost-yolg'on, matn | kutish, to'g'ri, xato, bloklangan | barcha rejim |
| Timer | davriy | ishlayapti, tugadi | S03 |
| O'yinchi HUD | ball/tanga/resurs | o'zgarishda animatsiya | S03/S04 |
| Sandiq tanlovchi | 3 sandiq | yopiq, ochilmoqda, effekt | Gold Quest/Candy/Santa |
| Nishon tanlovchi (o'yinchi ro'yxati) | take/swap/steal | tanlash, tasdiq | steal-rejimlar |
| Do'kon/upgrade paneli | narx kartalari | sotib olinadi/qimmat | Café/Factory |
| Liderbord | jonli/yakuniy | — | S05/S06 |
| Podium | 1-2-3 | konfetti | S06 |

## Inferred data model (QuizWiz game.js ga mos)

```
GameConfig   mode, matchType(solo|team), endCondition(questions|time|goal),
             goalValue, lateJoin, shuffle
             evidence: S01, help "How to Host", "Game Overview" maqolalari
             confidence: high

PlayerState  id, name, avatar, score,
             modeData: { gold | crypto | cash | fish[] | upgrades{} | lives | xp }
             evidence: har rejimning HUD/panel; Gold Quest wiki; confidence: high

ModeEvent    type(take|swap|steal|attack), fromPlayer, toPlayer, amount, at
             evidence: Gold Quest take/swap, Crypto Hack steal; confidence: high

ChestRoll    outcome(gold|x2|x3|take10|take25|swap|lose|nothing), weightByRank
             evidence: Gold Quest wiki (effekt ro'yxati, o'ringa bog'liq ehtimol)
             confidence: medium (aniq og'irliklar ichki — biz o'zimiz balanslaymiz)
```

Munosabatlar: Game 1-n Player; Player 1-n ModeEvent; GameConfig 1-1 Game.

## Feature matrix

`features.csv` ga qarang. Must: 4, should: 5, could: 6, skip: 6.

## Out of scope (ko'chirib bo'lmaydi yoki kerak emas)

- **Blook personajlari va ularning rasm/animatsiyalari** — Blooket IP. QuizWiz o'z Fluent Emoji (MIT) + o'z san'ati bilan.
- **Plus-only rejimlar** (Busy Bees, Laser Tag, Mini Mine, Star Grazer, Coco Cabana) — pulli, ustuvor emas.
- **Token iqtisodi, blook do'koni, sandiq/kosmetika market** — Blooket meta-progressiyasi, viktorina mexanikasiga aloqasiz.
- **Blooket jamoat savol kutubxonasi va foydalanuvchilari** — ularning tarmog'i/ma'lumoti.
- **Aniq ichki ball og'irliklari/RNG jadvallari** — ichki; biz o'z balansimizni tuzamiz.
- **Blooket ovoz/musiqa fayllari** — IP.

## Size

Ekranlar ~6 asosiy + rejimga xos panel (4). Rejimlar: ~15 (katalog), ulardan QuizWizда yo'q va ustuvor: ~6-8. Entitilar: 4.
Qiyin qismlar: real-time ko'p o'yinchi holati (Socket.IO bor — yengillashtiradi), steal/swap nishon tanlash oqimi, iqtisod/upgrade balansi, Tower Defense/Monster Brawl real-time xarita.
O'lcham bahosi:
- **Gold Quest:** M (bir hafta) — eng yuqori ta'sir, mavjud dvigel + sandiq/nishon paneli.
- **Crypto Hack:** S–M — Gold Quest steal infratuzilmasini qayta ishlatadi.
- **Café / Factory:** M har biri — iqtisod/upgrade, solo-do'st.
- **Fishing Frenzy / Blook Rush:** M — kolleksiya/olish.
- **Tower Defense / Deceptive Dinos:** L — real-time/sotsial, og'ir.

Keyingi qadam: `/replica-architect` — Gold Quest'ni birinchi vertikal bo'lak sifatida loyihalash (QuizWiz game.js/modes.js ichida), so'ng Crypto Hack.
