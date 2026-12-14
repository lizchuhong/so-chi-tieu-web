// These palettes are design suggestions, not predictions of financial outcomes.
// Conventional Western zodiac boundaries: BBC Schools, "my horoscope" table:
// https://downloads.bbc.co.uk/schools/teachers/underageandpregnant/uap_youth_pack.pdf
export const APPEARANCE_PALETTES = [
  { id: 'manifest', name: 'Manifest giàu', description: 'Xanh dịu · hồng đất · vàng nhạt', colors: ['#dce5b1', '#d896ad', '#dabe7e'], meta: '#edf0df' },
  { id: 'jade', name: 'Lộc xanh', description: 'Ngọc · kem · vàng', colors: ['#256747', '#dbe9c7', '#d8b75b'], meta: '#e8f0db' },
  { id: 'rose', name: 'Hồng phát', description: 'Hồng đất · đào nhạt · mận', colors: ['#cc94a6', '#f0dfd3', '#94334f'], meta: '#f4e7e9' },
  { id: 'gold', name: 'Phú quý', description: 'Vàng nhạt · kem · nâu', colors: ['#d8bf83', '#f3ead1', '#79551c'], meta: '#f2eddd' },
  { id: 'blue', name: 'Lộc biển', description: 'Lam · bạc · xanh trời', colors: ['#4777a0', '#d7eaf1', '#c4d4e1'], meta: '#dcebf1' },
  { id: 'sage', name: 'An nhiên', description: 'Sage · trắng · đất', colors: ['#6c9274', '#e7efdf', '#d7c2a3'], meta: '#edf1e7' },
];

export function validPalette(value) {
  return APPEARANCE_PALETTES.some(palette => palette.id === value);
}

export function validBirthDate(value, today) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value) || value < '1900-01-01' || value > today) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

const signs = [
  [120, 'Bảo Bình', 'Khí', 'gold'], [219, 'Song Ngư', 'Nước', 'blue'],
  [321, 'Bạch Dương', 'Lửa', 'rose'], [420, 'Kim Ngưu', 'Đất', 'jade'],
  [521, 'Song Tử', 'Khí', 'gold'], [621, 'Cự Giải', 'Nước', 'blue'],
  [723, 'Sư Tử', 'Lửa', 'rose'], [823, 'Xử Nữ', 'Đất', 'jade'],
  [923, 'Thiên Bình', 'Khí', 'gold'], [1023, 'Bọ Cạp', 'Nước', 'blue'],
  [1122, 'Nhân Mã', 'Lửa', 'rose'], [1222, 'Ma Kết', 'Đất', 'jade'],
];

export function suggestBirthdayPalette(birthDate, today) {
  if (!validBirthDate(birthDate, today)) return null;
  const date = Number(birthDate.slice(5, 7)) * 100 + Number(birthDate.slice(8));
  const sign = signs.findLast(([start]) => date >= start) ?? signs.at(-1);
  return { sign: sign[1], element: sign[2], palette: sign[3] };
}
