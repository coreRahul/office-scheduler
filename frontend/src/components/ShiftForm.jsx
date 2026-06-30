import { useState, useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle, Clock, Calendar, User, Briefcase } from 'lucide-react';
import api from '../utils/api';
import { TIME_OPTIONS, todayStr, to12, dur } from '../utils/time';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function ShiftForm({ employees, onSaved, editShift = null, onCancel }) {
  const [form, setForm] = useState({
    employeeId: editShift?.employee?._id || editShift?.employee || '',
    date:       editShift?.date       || todayStr(),
    startTime:  editShift?.startTime  || '09:00',
    endTime:    editShift?.endTime    || '17:00',
    task:       editShift?.task       || '',
    note:       editShift?.note       || '',
  });

  const [status,   setStatus]   = useState(null); // null | 'checking' | 'ok' | 'conflict'
  const [clash,    setClash]    = useState(null);
  const [saving,   setSaving]   = useState(false);
  const debounceRef = useRef(null);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setStatus(null); setClash(null);
  };

  // Auto-check on change
  useEffect(() => {
    if (!form.employeeId || !form.date || !form.startTime || !form.endTime) return;
    clearTimeout(debounceRef.current);
    setStatus('checking');
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await api.post('/shifts/check', {
          employeeId: form.employeeId,
          date:       form.date,
          startTime:  form.startTime,
          endTime:    form.endTime,
          excludeId:  editShift?._id,
        });
        if (data.available) { setStatus('ok'); setClash(null); }
        else                { setStatus('conflict'); setClash(data.conflict); }
      } catch { setStatus(null); }
    }, 500);
  }, [form.employeeId, form.date, form.startTime, form.endTime]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'conflict') { toast.error('Fix the conflict before saving'); return; }
    if (!form.employeeId)      { toast.error('Select an employee'); return; }
    setSaving(true);
    try {
      if (editShift) {
        await api.put(`/shifts/${editShift._id}`, form);
        toast.success('Shift updated ✓');
      } else {
        await api.post('/shifts', { ...form });
        toast.success('Shift assigned ✓');
      }
      onSaved?.();
    } catch (err) {
      const d = err.response?.data;
      if (d?.conflict) { setStatus('conflict'); setClash(d.clashWith); toast.error('⛔ Conflict detected!'); }
      else toast.error(d?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const empName = employees.find(e => e._id === form.employeeId)?.name || '';
  const duration = form.startTime && form.endTime ? dur(form.startTime, form.endTime) : '';

  return (
    <div className="max-w-xl mx-auto">
      <div className="card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600" />
          {editShift ? 'Edit Shift' : 'Assign New Shift'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Employee */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <User className="inline w-3.5 h-3.5 mr-1" />Employee *
            </label>
            <select value={form.employeeId} onChange={e => set('employeeId', e.target.value)}
              className="input" required>
              <option value="">— Select employee —</option>
              {employees.map(emp => (
                <option key={emp._id} value={emp._id}>{emp.name} · {emp.role}</option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Calendar className="inline w-3.5 h-3.5 mr-1" />Date *
            </label>
            <input type="date" value={form.date}
              onChange={e => set('date', e.target.value)}
              className="input" required />
          </div>

          {/* Time pickers */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Time *</label>
              <select value={form.startTime} onChange={e => set('startTime', e.target.value)} className="input">
                {TIME_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">End Time *</label>
              <select value={form.endTime} onChange={e => set('endTime', e.target.value)} className="input">
                {TIME_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Duration */}
          {duration && (
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Duration: <strong>{duration}</strong>
            </p>
          )}

          {/* Task */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Briefcase className="inline w-3.5 h-3.5 mr-1" />Task / Duty Name
            </label>
            <input type="text" value={form.task}
              onChange={e => set('task', e.target.value)}
              placeholder="e.g. Reception Duty, Field Work…"
              className="input" />
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Note (optional)</label>
            <textarea value={form.note} onChange={e => set('note', e.target.value)}
              rows={2} placeholder="Any additional notes…" className="input resize-none" />
          </div>

          {/* ── Availability status ── */}
          {status === 'checking' && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin inline-block" />
              Checking availability…
            </div>
          )}

          {status === 'ok' && (
            <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 animate-fade-in">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              <p className="text-sm font-semibold text-emerald-700">✅ Time slot is available for {empName}</p>
            </div>
          )}

          {status === 'conflict' && (
            <div className="conflict-box border border-red-400 animate-fade-in">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <p className="text-sm font-bold text-red-700">⛔ Scheduling Conflict Detected!</p>
                  <p className="text-sm text-red-600 mt-0.5">
                    <strong>{empName}</strong> already has a shift during this time.
                    Please choose a different slot.
                  </p>
                  {clash && (
                    <p className="text-xs text-red-500 mt-1.5 font-medium bg-red-100 px-2.5 py-1 rounded-lg inline-block">
                      Conflicts with: {clash.task || 'Duty'} · {to12(clash.startTime)} – {to12(clash.endTime)}
                      {clash.date && clash.date !== form.date ? ` (${clash.date})` : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            {onCancel && (
              <button type="button" onClick={onCancel} className="btn-gray flex-1">Cancel</button>
            )}
            <button
              type="submit"
              disabled={saving || status === 'conflict' || status === 'checking'}
              className={clsx('flex-1 btn-blue flex items-center justify-center gap-2',
                status === 'conflict' && 'opacity-40 cursor-not-allowed'
              )}
            >
              {saving
                ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                : editShift ? 'Update Shift' : 'Assign Shift'
              }
            </button>
          </div>

          {status === 'conflict' && (
            <p className="text-xs text-center text-red-500 font-medium">
              ⚠️ Button disabled until conflict is resolved
            </p>
          )}
        </form>
      </div>

      {/* Quick tips */}
      <div className="mt-4 card p-4">
        <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">How conflicts are detected</p>
        <ul className="text-xs text-slate-400 space-y-1.5">
          <li>🔴 1:00 PM – 3:00 PM overlaps with 2:00 PM – 5:00 PM → <strong className="text-red-500">Blocked</strong></li>
          <li>🔴 2:30 PM – 4:30 PM inside existing 2:00 PM – 5:00 PM → <strong className="text-red-500">Blocked</strong></li>
          <li>✅ Before or after existing shift → <strong className="text-emerald-600">Allowed</strong></li>
          <li>✅ Overnight shifts (11 PM – 2 AM) → <strong className="text-emerald-600">Supported</strong></li>
        </ul>
      </div>
    </div>
  );
}
