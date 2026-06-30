export const to12 = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${p}`;
};
export const todayStr = () => new Date().toISOString().split('T')[0];
export const fmtDate  = (d) => {
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' });
};
export const dur = (s, e) => {
  let m = toMins(e) - toMins(s);
  if (m <= 0) m += 1440;
  const h = Math.floor(m / 60), min = m % 60;
  return h > 0 ? (min > 0 ? `${h}h ${min}m` : `${h}h`) : `${min}m`;
};
export const toMins = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const TIME_OPTIONS = (() => {
  const opts = [];
  for (let h = 0; h < 24; h++)
    for (let m = 0; m < 60; m += 15) {
      const v = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
      opts.push({ value: v, label: to12(v) });
    }
  return opts;
})();
export const getWeek = (dateStr) => {
  const d = new Date(dateStr + 'T00:00:00');
  const day = (d.getDay() + 6) % 7;
  const mon = new Date(d); mon.setDate(d.getDate() - day);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(mon); dt.setDate(mon.getDate() + i);
    return dt.toISOString().split('T')[0];
  });
};
