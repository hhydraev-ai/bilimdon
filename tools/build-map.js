// Natural Earth (world-atlas) ma'lumotlaridan O'zbekiston va qo'shnilar konturini SVG yo'llariga aylantirish
const topo = require('world-atlas/countries-50m.json');
const { feature } = require('topojson-client');
const all = feature(topo, topo.objects.countries).features;
const want = { '860': 'uz', '398': 'kz', '417': 'kg', '762': 'tj', '795': 'tm', '004': 'af' };
const LON0 = 55.6, LON1 = 73.6, LAT0 = 36.9, LAT1 = 45.9, K = Math.cos((41 * Math.PI) / 180);
const W = 1060;
const sx = W / ((LON1 - LON0) * K);
const H = Math.round((LAT1 - LAT0) * sx);
const P = (lon, lat) => [((lon - LON0) * K * sx), ((LAT1 - lat) * sx)];
const r1 = (n) => Math.round(n * 10) / 10;
function pathOf(geom) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  let d = '';
  for (const poly of polys) for (const ring of poly) {
    let prev = null;
    ring.forEach(([lon, lat], i) => {
      const [x, y] = P(lon, lat);
      const pt = `${r1(x)} ${r1(y)}`;
      if (pt === prev) return;
      d += (i === 0 ? 'M' : 'L') + pt;
      prev = pt;
    });
    d += 'Z';
  }
  return d;
}
const shapes = {};
all.forEach((f) => { const id = String(f.id).padStart(3, '0'); if (want[id]) shapes[want[id]] = pathOf(f.geometry); });
const cities = [
  ['nukus', 42.46, 59.60, 'Nukus', 'Нукус'], ['moynoq', 43.77, 59.02, "Mo'ynoq", 'Муйнак'], ['xiva', 41.38, 60.36, 'Xiva', 'Хива'],
  ['zarafshon', 41.57, 64.20, 'Zarafshon', 'Зарафшан'], ['buxoro', 39.77, 64.42, 'Buxoro', 'Бухара'], ['navoiy', 40.10, 65.37, 'Navoiy', 'Навои'],
  ['qarshi', 38.86, 65.79, 'Qarshi', 'Карши'], ['shahrisabz', 39.06, 66.83, 'Shahrisabz', 'Шахрисабз'], ['termiz', 37.22, 67.28, 'Termiz', 'Термез'],
  ['samarqand', 39.65, 66.96, 'Samarqand', 'Самарканд'], ['jizzax', 40.12, 67.84, 'Jizzax', 'Джизак'], ['guliston', 40.49, 68.78, 'Guliston', 'Гулистан'],
  ['toshkent', 41.30, 69.24, 'Toshkent', 'Ташкент'], ['qoqon', 40.53, 70.94, "Qo'qon", 'Коканд'], ['namangan', 41.00, 71.67, 'Namangan', 'Наманган'],
  ['fargona', 40.39, 71.78, "Farg'ona", 'Фергана'], ['andijon', 40.78, 72.34, 'Andijon', 'Андижан'],
].map(([id, lat, lon, uz, ru]) => { const [x, y] = P(lon, lat); return { id, x: Math.round(x), y: Math.round(y), uz, ru }; });
console.log(JSON.stringify({ W, H, shapes, cities }));
