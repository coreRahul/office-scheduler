import { useState } from 'react';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const ROLES = ['Staff','Manager','Supervisor','Guard','Driver','Nurse','Technician','Clerk','Officer','Other'];
const DEPTS = ['General','Engineering','Design','Marketing','Sales','HR','Finance','Operations','Support','Management'];

export default function EmployeePanel({ employees, onRefresh }) {
  const [adding,   setAdding]   = useState(false);
  const [editId,   setEditId]   = useState(null);
  const [form,     setForm]     = useState({ name: '', role: 'Staff', department: 'General' });
  const [saving,   setSaving]   = useState(false);

  const reset = () => { setAdding(false); setEditId(null); setForm({ name: '', role: 'Staff', department: 'General' }); };

  const save = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/employees/${editId}`, form);
        toast.success('Employee updated');
      } else {
        await api.post('/employees', form);
        toast.success('Employee added');
      }
      reset(); onRefresh();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setSaving(false);
  };

  const del = async (id, name) => {
    if (!confirm(`Remove ${name}? Their shifts will remain.`)) return;
    await api.delete(`/employees/${id}`);
    toast.success('Removed'); onRefresh();
  };

  const startEdit = (emp) => {
    setEditId(emp._id);
    setForm({ name: emp.name, role: emp.role, department: emp.department });
    setAdding(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Team Members</h2>
        {!adding && !editId && (
          <button onClick={() => { setAdding(true); setEditId(null); setForm({ name:'', role:'Staff', department:'General' }); }}
            className="btn-blue flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Employee
          </button>
        )}
      </div>

      {/* Add / Edit form */}
      {(adding || editId) && (
        <div className="card p-5 border-2 border-blue-200 animate-slide-up">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">{editId ? 'Edit Employee' : 'New Employee'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <input value={form.name} onChange={e => setForm(f=>({...f, name: e.target.value}))}
              placeholder="Full name *" className="input" autoFocus />
            <select value={form.role} onChange={e => setForm(f=>({...f, role: e.target.value}))} className="input">
              {ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
            <select value={form.department} onChange={e => setForm(f=>({...f, department: e.target.value}))} className="input">
              {DEPTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={reset} className="btn-gray flex items-center gap-1.5"><X className="w-3.5 h-3.5"/>Cancel</button>
            <button onClick={save} disabled={saving} className="btn-blue flex items-center gap-1.5">
              {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/> : <Check className="w-3.5 h-3.5"/>}
              {editId ? 'Save' : 'Add'}
            </button>
          </div>
        </div>
      )}

      {/* Employee list */}
      {employees.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <p className="text-4xl mb-3">👥</p>
          <p>No employees added yet. Click <strong>Add Employee</strong> to start.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500">Name</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500">Role</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500">Department</th>
                <th className="px-4 py-3 w-20" />
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, i) => (
                <tr key={emp._id} className={clsx('border-b border-slate-50', i%2===0&&'bg-slate-50/30')}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                        style={{ backgroundColor: emp.color || '#3b82f6' }}>
                        {emp.name[0].toUpperCase()}
                      </div>
                      <span className="font-medium text-slate-800">{emp.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{emp.role}</td>
                  <td className="px-4 py-3 text-slate-500">{emp.department}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => startEdit(emp)}
                        className="p-1.5 hover:bg-blue-50 rounded-lg text-slate-400 hover:text-blue-600 transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => del(emp._id, emp.name)}
                        className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
