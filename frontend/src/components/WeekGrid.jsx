import { useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import { getWeek, to12, fmtDate, toMins, todayStr } from '../utils/time';
import api from '../utils/api';
import Modal from './Modal';
import ShiftForm from './ShiftForm';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const today = todayStr();

// Detect visual overlaps among shifts on same day+employee for red highlight
function hasVisualConflict(shift, allShifts) {
  return allShifts.some(s =>
    s._id !== shift._id &&
    s.employee?._id === shift.employee?._id &&
    s.date === shift.date &&
    s.startMins < shift.endMins &&
    shift.startMins < s.endMins
  );
}

export default function WeekGrid({ employees, shifts, weekStart, setWeekStart, onRefresh }) {
  const [editShift, setEditShift] = useState(null);
  const weekDays = getWeek(weekStart);

  const nav = (dir) => {
    const d = new Date(weekStart + 'T00:00:00');
    d.setDate(d.getDate() + dir * 7);
    setWeekStart(d.toISOString().split('T')[0]);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this shift?')) return;
    await api.delete(`/shifts/${id}`);
    toast.success('Shift removed');
    onRefresh();
  };

  const shiftsForDay = (empId, date) =>
    shifts.filter(s => s.employee?._id === empId && s.date === date);

  const conflictCount = shifts.filter(s => hasVisualConflict(s, shifts)).length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => nav(-1)} className="p-2 rounded-xl hover:bg-slate-200 transition-colors">
            <ChevronLeft className="w-4 h-4 text-slate-600" />
          </button>
          <button onClick={() => setWeekStart(getWeek(today)[0])}
            className="btn-gray text-xs px-3 py-2">Today</button>
          <button onClick={() => nav(1)} className="p-2 rounded-xl hover:bg-slate-200 transition-colors">
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>
          <span className="text-sm font-semibold text-slate-700 ml-1">
            {fmtDate(weekDays[0])} – {fmtDate(weekDays[6])}
          </span>
        </div>

        {conflictCount > 0 && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span className="text-xs font-semibold text-red-600">
              {conflictCount} conflict{conflictCount !== 1 ? 's' : ''} detected
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block opacity-80"/>Shift</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block opacity-80"/>Conflict</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-slate-100 border border-slate-200 inline-block"/>Available</span>
      </div>

      {employees.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <p className="text-lg mb-1">No employees yet</p>
          <p className="text-sm">Go to <strong>Employees</strong> tab to add team members</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 w-36 shrink-0">Employee</th>
                {weekDays.map(d => (
                  <th key={d} className={clsx(
                    'px-2 py-3 text-center text-xs font-semibold min-w-[120px]',
                    d === today ? 'text-blue-600 bg-blue-50' : 'text-slate-500'
                  )}>
                    <div>{new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div className={clsx('text-base font-bold',
                      d === today ? 'text-blue-600' : 'text-slate-800')}>
                      {new Date(d + 'T00:00:00').getDate()}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, ei) => (
                <tr key={emp._id} className={clsx('border-b border-slate-50', ei % 2 === 0 && 'bg-slate-50/40')}>
                  {/* Employee name */}
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: emp.color || '#3b82f6' }}>
                        {emp.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 text-xs leading-tight">{emp.name}</p>
                        <p className="text-[10px] text-slate-400">{emp.role}</p>
                      </div>
                    </div>
                  </td>

                  {/* Day cells */}
                  {weekDays.map(date => {
                    const dayShifts = shiftsForDay(emp._id, date);
                    return (
                      <td key={date} className={clsx('px-1.5 py-2 align-top',
                        date === today && 'bg-blue-50/40')}>
                        {dayShifts.length === 0 ? (
                          <div className="h-10 flex items-center justify-center text-slate-200 text-xs">—</div>
                        ) : (
                          <div className="space-y-1">
                            {dayShifts.map(shift => {
                              const isConflict = hasVisualConflict(shift, shifts);
                              return (
                                <div key={shift._id}
                                  className={clsx(
                                    'rounded-lg px-2 py-1.5 text-white text-[10px] leading-tight group relative',
                                    isConflict
                                      ? 'bg-red-500 ring-2 ring-red-300 animate-pulse'
                                      : 'opacity-90'
                                  )}
                                  style={{ backgroundColor: isConflict ? '#ef4444' : (emp.color || '#3b82f6') }}
                                >
                                  {isConflict && (
                                    <div className="flex items-center gap-1 mb-0.5">
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      <span className="font-bold text-[9px]">CONFLICT</span>
                                    </div>
                                  )}
                                  <p className="font-semibold truncate">{shift.task || 'Duty'}</p>
                                  <p className="opacity-80">{to12(shift.startTime)} – {to12(shift.endTime)}</p>

                                  {/* Action buttons on hover */}
                                  <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5">
                                    <button onClick={() => setEditShift(shift)}
                                      className="p-0.5 bg-white/20 hover:bg-white/40 rounded transition-colors">
                                      <Edit2 className="w-2.5 h-2.5" />
                                    </button>
                                    <button onClick={() => handleDelete(shift._id)}
                                      className="p-0.5 bg-white/20 hover:bg-red-400/60 rounded transition-colors">
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Shift list below grid */}
      {shifts.length > 0 && (
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
            All shifts this week ({shifts.length})
          </p>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {shifts.map(s => {
              const isConflict = hasVisualConflict(s, shifts);
              return (
                <div key={s._id}
                  className={clsx('flex items-center justify-between p-3 rounded-xl text-sm',
                    isConflict
                      ? 'bg-red-50 border border-red-200'
                      : 'bg-slate-50 border border-slate-100'
                  )}>
                  <div className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: isConflict ? '#ef4444' : (s.employee?.color || '#3b82f6') }} />
                    <div>
                      <span className="font-semibold text-slate-800">{s.employee?.name}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-600">{s.task || 'Duty'}</span>
                      {isConflict && (
                        <span className="ml-2 text-xs text-red-600 font-bold bg-red-100 px-1.5 py-0.5 rounded-full">
                          ⚠ Conflict
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{fmtDate(s.date)}</span>
                    <span>{to12(s.startTime)} – {to12(s.endTime)}</span>
                    <button onClick={() => setEditShift(s)}
                      className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors">
                      <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                    <button onClick={() => handleDelete(s._id)}
                      className="p-1.5 hover:bg-red-100 rounded-lg transition-colors">
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Edit modal */}
      <Modal open={!!editShift} onClose={() => setEditShift(null)} title="Edit Shift">
        {editShift && (
          <ShiftForm
            employees={employees}
            editShift={editShift}
            onSaved={() => { setEditShift(null); onRefresh(); }}
            onCancel={() => setEditShift(null)}
          />
        )}
      </Modal>
    </div>
  );
}
