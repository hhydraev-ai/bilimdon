'use strict';

// Pin savoli uchun oddiy rasm: to'rtta shakl, qizil doirani topish kerak
const SHAPES_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
<rect width="600" height="400" fill="#e9f5f2"/>
<rect x="60" y="70" width="120" height="120" rx="14" fill="#4c6ef5"/>
<polygon points="420,60 500,200 340,200" fill="#12b886"/>
<circle cx="450" cy="300" r="62" fill="#e03131"/>
<polygon points="150,240 172,290 226,294 184,328 198,380 150,350 102,380 116,328 74,294 128,290" fill="#fab005"/>
</svg>`;

function sampleQuiz() {
  const pinImage = 'data:image/svg+xml;base64,' + Buffer.from(SHAPES_SVG).toString('base64');
  return {
    title: 'Bilimdon: namunaviy viktorina',
    description: "Barcha savol turlarini ko'rsatadigan namuna. Tahrirlang yoki o'z viktorinangizni yarating.",
    questions: [
      { type: 'slide', text: "Xush kelibsiz! Telefoningizda javob bering, eng tez va to'g'ri javob ko'proq ball oladi." },
      { type: 'quiz', text: "O'zbekistonning poytaxti qaysi shahar?", time: 20, points: 1,
        options: ['Samarqand', 'Toshkent', 'Buxoro', 'Xiva'], correct: [1] },
      { type: 'truefalse', text: 'Amudaryo Orol dengiziga quyiladi.', time: 15, points: 1, correct: true },
      { type: 'quiz', text: 'Qaysilari tub sonlar? (bir nechtasini tanlang)', time: 25, points: 1, multi: true,
        options: ['2', '4', '7', '9'], correct: [0, 2] },
      { type: 'type', text: "Alisher Navoiyning “Xamsa”si nechta dostondan iborat? (raqam yoki so'z bilan)", time: 30, points: 1,
        accepted: ['5', 'besh', 'beshta'] },
      { type: 'puzzle', text: 'Sayyoralarni Quyoshga yaqinidan boshlab tartiblang', time: 40, points: 1,
        items: ['Merkuriy', 'Venera', 'Yer', 'Mars'] },
      { type: 'slider', text: "Kabisa bo'lmagan yilda necha kun bor?", time: 25, points: 1,
        min: 300, max: 400, step: 1, correct: 365, tolerance: 0 },
      { type: 'pin', text: 'Rasmdagi qizil doirani belgilang', time: 20, points: 2, image: pinImage,
        target: { x: 0.75, y: 0.75 }, radius: 0.11, aspect: 1.5 },
      { type: 'poll', text: 'Qaysi fan sizga ko\'proq yoqadi?', time: 20,
        options: ['Matematika', 'Tarix', 'Biologiya', 'Informatika'] },
      { type: 'wordcloud', text: "Bitta so'z bilan: bugungi kayfiyatingiz?", time: 30 },
      { type: 'scale', text: 'Viktorina sizga qanchalik yoqdi?', time: 20, low: 'Umuman', high: 'Juda zo\'r', steps: 5 },
      { type: 'open', text: 'Keyingi viktorina qaysi mavzuda bo\'lsin?', time: 45 },
    ],
  };
}

module.exports = { sampleQuiz };
