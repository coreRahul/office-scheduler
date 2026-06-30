function toMins(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
function adjDates(d) {
  const prev = new Date(d); prev.setDate(prev.getDate() - 1);
  const next = new Date(d); next.setDate(next.getDate() + 1);
  return [prev.toISOString().split('T')[0], d, next.toISOString().split('T')[0]];
}
function nextDate(d) {
  const dt = new Date(d); dt.setDate(dt.getDate() + 1);
  return dt.toISOString().split('T')[0];
}
function prevDate(d) {
  const dt = new Date(d); dt.setDate(dt.getDate() - 1);
  return dt.toISOString().split('T')[0];
}
function overlaps(s1, e1, s2, e2) { return s1 < e2 && s2 < e1; }

function detectConflict(proposed, existing, excludeId = null) {
  const ps = toMins(proposed.startTime);
  const pe = toMins(proposed.endTime);
  const pOver = pe <= ps;

  for (const s of existing) {
    if (excludeId && s._id.toString() === excludeId) continue;
    const es = s.startMins, ee = s.endMins;
    const eOver = ee <= es;

    if (s.date === proposed.date) {
      if (!pOver && !eOver && overlaps(ps, pe, es, ee)) return { conflict: true, with: s };
      if (pOver  && !eOver && overlaps(ps, 1440, es, ee)) return { conflict: true, with: s };
      if (!pOver && eOver  && overlaps(ps, pe, es, 1440)) return { conflict: true, with: s };
      if (pOver  && eOver) return { conflict: true, with: s };
    }
    if (pOver && s.date === nextDate(proposed.date) && !eOver && overlaps(0, pe, es, ee))
      return { conflict: true, with: s };
    if (eOver && s.date === prevDate(proposed.date) && !pOver && overlaps(ps, pe, 0, ee))
      return { conflict: true, with: s };
  }
  return { conflict: false, with: null };
}

module.exports = { detectConflict, toMins, adjDates };
