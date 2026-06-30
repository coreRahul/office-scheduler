import { useState, useEffect, useRef } from 'react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Clock, Calendar, Trash2, Search, Plus } from 'lucide-react';
import api from './utils/api';
import { TIME_OPTIONS, to12, todayStr, fmtDate, dur } from './utils/time';
import clsx from 'clsx';

/* ── Indian Army JCO & OR Ranks ───────────────────────────────────────────── */
const RANKS = [
  // Junior Commissioned Officers (JCO)
  'Subedar Major',
  'Subedar',
  'Naib Subedar',
  // Other Ranks (OR)
  'Havildar Major',
  'Havildar',
  'Naik',
  'Lance Naik',
  'Sepoy',
  'Rifleman',
  'Trooper',
  'Gunner',
  'Sapper',
  'Signalman',
  'Craftsman',
  'Driver',
  'Sowar',
];

/* ══════════════════════════════════════════════════════════════════════════
   BOOKING FORM
══════════════════════════════════════════════════════════════════════════ */
function BookingForm({ onBooked }) {
  const INIT = { sno:'', name:'', rank:'Sepoy', date: todayStr(), startTime:'08:00', endTime:'16:00', task:'' };
  const [form,   setForm]   = useState(INIT);
  const [status, setStatus] = useState(null);   // null | 'checking' | 'ok' | 'conflict'
  const [clash,  setClash]  = useState(null);
  const [saving, setSaving] = useState(false);
  const timer = useRef(null);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setStatus(null);
    setClash(null);
  };

  // Auto-check conflict whenever sno/date/times change
  useEffect(() => {
    const { sno, date, startTime, endTime } = form;
    if (!sno.trim() || !date || !startTime || !endTime) { setStatus(null); return; }
    clearTimeout(timer.current);
    setStatus('checking');
    timer.current = setTimeout(async () => {
      try {
        const { data } = await api.post('/shifts/check', { sno, date, startTime, endTime });
        if (data.available) { setStatus('ok');       setClash(null); }
        else                { setStatus('conflict'); setClash(data.conflict); }
      } catch { setStatus(null); }
    }, 500);
    return () => clearTimeout(timer.current);
  }, [form.sno, form.date, form.startTime, form.endTime]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.sno.trim())  { toast.error('S.No is required'); return; }
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    if (status === 'conflict') { toast.error('Fix conflict before booking'); return; }
    setSaving(true);
    try {
      await api.post('/shifts', form);
      toast.success(`✅ Slot booked for ${form.name}`);
      setForm(INIT);
      setStatus(null);
      onBooked();
    } catch (err) {
      const d = err.response?.data;
      if (d?.conflict) { setStatus('conflict'); setClash(d.clashWith); toast.error('⛔ Conflict!'); }
      else toast.error(d?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const duration = form.startTime && form.endTime ? dur(form.startTime, form.endTime) : '';

  return (
    <div className="card p-6">
      <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
        <Plus className="w-5 h-5 text-blue-600" />
        Book Time Slot
      </h2>

      <form onSubmit={submit} className="space-y-4">

        {/* Row 1: S.No / Name / Rank */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="label">S.No *</label>
            <input
              value={form.sno}
              onChange={e => set('sno', e.target.value.toUpperCase())}
              placeholder="e.g. 1234 or TS-005"
              className="input uppercase font-mono"
              required
            />
          </div>
          <div>
            <label className="label">Name *</label>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="Full name"
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Rank *</label>
            <select value={form.rank} onChange={e => set('rank', e.target.value)} className="input">
              {RANKS.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
        </div>

        {/* Row 2: Date / Start / End */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="label"><Calendar className="inline w-3.5 h-3.5 mr-1" />Date *</label>
            <input type="date" value={form.date}
              onChange={e => set('date', e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label"><Clock className="inline w-3.5 h-3.5 mr-1" />Start Time *</label>
            <select value={form.startTime} onChange={e => set('startTime', e.target.value)} className="input">
              {TIME_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label"><Clock className="inline w-3.5 h-3.5 mr-1" />End Time *</label>
            <select value={form.endTime} onChange={e => set('endTime', e.target.value)} className="input">
              {TIME_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        {/* Duration hint */}
        {duration && (
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Duration: <strong>{duration}</strong>
          </p>
        )}

        {/* Task */}
        <div>
          <label className="label">Task / Duty (optional)</label>
          <input
            value={form.task}
            onChange={e => set('task', e.target.value)}
            placeholder="e.g. Gate Duty, Patrol, Office Watch…"
            className="input"
          />
        </div>

        {/* ── Conflict / OK indicator ── */}
        {status === 'checking' && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin inline-block" />
            Checking availability…
          </div>
        )}

        {status === 'ok' && (
          <div className="fade-up flex items-center gap-3 bg-emerald-50 border-2 border-emerald-200 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <p className="text-sm font-semibold text-emerald-700">✅ Time slot is available — ready to book!</p>
          </div>
        )}

        {status === 'conflict' && (
          <div className="conflict-blink border fade-up">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 animate-bounce mt-0.5" />
              <div>
                <p className="font-bold text-red-700 text-base">⛔ Scheduling Conflict Detected!</p>
                <p className="text-sm text-red-600 mt-1">
                  <strong>{form.name || form.sno}</strong> already has a booked slot overlapping this time.
                  Please choose a different time.
                </p>
                {clash && (
                  <div className="mt-2 bg-red-100 border border-red-300 rounded-lg px-3 py-2 inline-block text-xs">
                    <p className="font-bold text-red-700">Conflicts with: {clash.task || 'Duty'}</p>
                    <p className="text-red-600">
                      {clash.date !== form.date ? clash.date + ' · ' : ''}
                      {to12(clash.startTime)} – {to12(clash.endTime)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={() => { setForm(INIT); setStatus(null); }} className="btn-gray">
            Clear
          </button>
          <button
            type="submit"
            disabled={saving || status === 'conflict' || status === 'checking'}
            className={clsx(
              'btn-blue flex-1 flex items-center justify-center gap-2',
              status === 'conflict' && 'opacity-40 cursor-not-allowed'
            )}
          >
            {saving
              ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Booking…</>
              : '📋  Book Slot'
            }
          </button>
        </div>

        {status === 'conflict' && (
          <p className="text-center text-xs font-semibold text-red-500">
            ⚠ Submit disabled until conflict is resolved
          </p>
        )}
      </form>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════════════════════════════ */
export default function App() {
  const [shifts,  setShifts]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  const loadShifts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/shifts');
      setShifts(data.shifts || []);
    } catch { setShifts([]); }
    setLoading(false);
  };

  useEffect(() => { loadShifts(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this booking?')) return;
    await api.delete(`/shifts/${id}`);
    toast.success('Booking removed');
    loadShifts();
  };

  const filtered = shifts.filter(s => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.sno.toLowerCase().includes(q)  ||
      s.rank.toLowerCase().includes(q) ||
      (s.task || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-100">

      {/* ── Header ── */}
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Duty Shift Scheduler</h1>
            <p className="text-blue-200 text-xs">Book & manage duty time slots</p>
          </div>
          <span className="ml-auto bg-white/15 px-3 py-1 rounded-full text-sm">
            {shifts.length} slot{shifts.length !== 1 ? 's' : ''} booked
          </span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">

        {/* ── Booking form ── */}
        <BookingForm onBooked={loadShifts} />

        {/* ── All booked slots ── */}
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              All Booked Slots
              <span className="text-sm font-normal text-slate-400">({filtered.length} showing)</span>
            </h3>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search name, S.No, rank…"
                  className="input pl-8 w-52 text-xs py-2"
                />
              </div>
              {search && (
                <button onClick={() => setSearch('')} className="text-xs text-slate-400 hover:text-slate-600 underline">
                  Clear
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-400 text-sm">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-200" />
              <p className="font-semibold text-slate-500">
                {search ? 'No results found' : 'No bookings yet'}
              </p>
              <p className="text-sm mt-1">
                {search ? 'Try a different search' : 'Use the form above to book the first slot'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['S.No', 'Name', 'Rank', 'Date', 'Time Slot', 'Task', ''].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, i) => (
                    <tr key={s._id}
                      className={clsx('border-b border-slate-50 hover:bg-blue-50/30 transition-colors',
                        i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40')}>
                      <td className="px-4 py-3 font-mono font-bold text-blue-700">{s.sno}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{s.name}</td>
                      <td className="px-4 py-3 text-slate-600">{s.rank}</td>
                      <td className="px-4 py-3 text-slate-600">{fmtDate(s.date)}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {to12(s.startTime)} – {to12(s.endTime)}
                        <span className="ml-2 text-xs text-slate-400 font-normal">
                          ({dur(s.startTime, s.endTime)})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{s.task || '—'}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => handleDelete(s._id)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-slate-300 hover:text-red-500 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Toaster position="top-right"
        toastOptions={{ style: { borderRadius: '12px', fontSize: '14px' } }} />
    </div>
  );
}
