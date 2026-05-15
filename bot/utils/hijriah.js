// Simple Hijriah date converter
// Based on Kuwaiti algorithm

const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir',
  'Jumadil Awal', 'Jumadil Akhir', 'Rajab', 'Syaban',
  'Ramadhan', 'Syawal', 'Dzulqaidah', 'Dzulhijjah',
];

function gregorianToHijri(date) {
  const d = new Date(date);
  const gd = d.getDate();
  const gm = d.getMonth();
  const gy = d.getFullYear();

  let jd =
    intPart((1461 * (gy + 4800 + intPart((gm + 1 - 14) / 12))) / 4) +
    intPart((367 * (gm + 1 - 2 - 12 * intPart((gm + 1 - 14) / 12))) / 12) -
    intPart((3 * intPart((gy + 4900 + intPart((gm + 1 - 14) / 12)) / 100)) / 4) +
    gd - 32075;

  const l = jd - 1948440 + 10632;
  const n = intPart((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    intPart((10985 - l2) / 5316) * intPart((50 * l2) / 17719) +
    intPart(l2 / 5670) * intPart((43 * l2) / 15238);
  const l3 = l2 - intPart((30 - j) / 15) * intPart((17719 * j) / 50) - intPart(j / 16) * intPart((15238 * j) / 43) + 29;
  const hm = intPart((24 * l3) / 709);
  const hd = l3 - intPart((709 * hm) / 24);
  const hy = 30 * n + j - 30;

  return {
    day: hd,
    month: hm,
    year: hy,
    monthName: HIJRI_MONTHS[hm - 1] || '',
  };
}

function intPart(x) {
  return x < 0 ? Math.ceil(x - 0.5) : Math.floor(x + 0.5);
}

function formatHijri(date) {
  const h = gregorianToHijri(date);
  return `${h.day} ${h.monthName} ${h.year} H`;
}

module.exports = { gregorianToHijri, formatHijri, HIJRI_MONTHS };
