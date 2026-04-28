import React, { useEffect, useState, useCallback } from 'react';
import Layout from '../../components/common/Layout';
import { getStudents, getClasses, createStudent, updateStudent, deleteStudent } from '../../services/api';
import { GraduationCap, BookOpen, Users, UserCog, TrendingUp, Plus, Search, Edit2, Trash2, X, CheckCircle, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/admin', icon: TrendingUp, label: 'Dashboard' },
  { to: '/admin/students', icon: GraduationCap, label: 'Students' },
  { to: '/admin/classes', icon: BookOpen, label: 'Classes' },
  { to: '/admin/users', icon: UserCog, label: 'Users' },
  { to: '/admin/reports', icon: TrendingUp, label: 'Reports' },
];

const EMPTY_FORM = { name:'', email:'', phone:'', classId:'', gender:'Male', dateOfBirth:'', address:'' };

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        getStudents({ search, classId: classFilter, page, limit: 20 }),
        getClasses()
      ]);
      setStudents(sRes.data.data);
      setTotal(sRes.data.total);
      setClasses(cRes.data.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, [search, classFilter, page]);

  useEffect(() => { loadData(); }, [loadData]);

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (s) => { setEditing(s._id); setForm({ name: s.name, email: s.email, phone: s.phone||'', classId: s.classId?._id||'', gender: s.gender||'Male', dateOfBirth: s.dateOfBirth ? s.dateOfBirth.slice(0,10) : '', address: s.address||'' }); setShowModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.classId) { toast.error('Please select a class'); return; }
    setSaving(true);
    try {
      if (editing) { await updateStudent(editing, form); toast.success('Student updated'); }
      else { await createStudent(form); toast.success('Student added'); }
      setShowModal(false);
      loadData();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this student?')) return;
    try { await deleteStudent(id); toast.success('Student deactivated'); loadData(); }
    catch { toast.error('Delete failed'); }
  };

  const getPctColor = (pct) => pct >= 75 ? 'text-green-600' : pct >= 50 ? 'text-yellow-600' : 'text-red-600';

  return (
    <Layout navLinks={NAV} title="Students Management">
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input placeholder="Search students..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="input pl-9" />
          </div>
          <select value={classFilter} onChange={e => { setClassFilter(e.target.value); setPage(1); }} className="input sm:w-48">
            <option value="">All Classes</option>
            {classes.map(c => <option key={c._id} value={c._id}>Grade {c.grade} - {c.name} ({c.section})</option>)}
          </select>
          <button onClick={openAdd} className="btn-primary whitespace-nowrap"><Plus size={16} />Add Student</button>
        </div>

        <div className="text-sm text-gray-500">{total} students found</div>

        {/* Table */}
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['ID','Name','Class','Phone','Attendance','Status','Actions'].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">{h}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-400">Loading...</td></tr>
                ) : students.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-400">No students found</td></tr>
                ) : students.map(s => (
                  <tr key={s._id} className="table-row">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{s.studentId}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">{s.name.charAt(0)}</div>
                        <div><div className="font-medium text-gray-900">{s.name}</div><div className="text-xs text-gray-400">{s.email}</div></div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{s.classId ? `Gr.${s.classId.grade} ${s.classId.name}` : '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${s.attendanceSummary?.percentage >= 75 ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${s.attendanceSummary?.percentage||0}%` }}></div></div>
                        <span className={`font-semibold text-xs ${getPctColor(s.attendanceSummary?.percentage)}`}>{s.attendanceSummary?.percentage||0}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {s.attendanceSummary?.percentage >= 75
                        ? <span className="badge-present"><CheckCircle size={10} className="mr-1" />Eligible</span>
                        : <span className="badge-absent"><AlertTriangle size={10} className="mr-1" />At Risk</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(s._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          {total > 20 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-500">Page {page} of {Math.ceil(total/20)}</span>
              <div className="flex gap-2">
                <button disabled={page===1} onClick={() => setPage(p=>p-1)} className="btn-secondary text-xs py-1 px-3 disabled:opacity-40">Prev</button>
                <button disabled={page>=Math.ceil(total/20)} onClick={() => setPage(p=>p+1)} className="btn-secondary text-xs py-1 px-3 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-lg">{editing ? 'Edit Student' : 'Add New Student'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2"><label className="label">Full Name *</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input" required /></div>
                <div className="col-span-2"><label className="label">Email *</label><input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="input" required /></div>
                <div><label className="label">Phone</label><input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="input" /></div>
                <div><label className="label">Gender</label>
                  <select value={form.gender} onChange={e => setForm({...form, gender: e.target.value})} className="input">
                    {['Male','Female','Other'].map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div><label className="label">Class *</label>
                  <select value={form.classId} onChange={e => setForm({...form, classId: e.target.value})} className="input" required>
                    <option value="">Select Class</option>
                    {classes.map(c => <option key={c._id} value={c._id}>Grade {c.grade} - {c.name} ({c.section})</option>)}
                  </select>
                </div>
                <div><label className="label">Date of Birth</label><input type="date" value={form.dateOfBirth} onChange={e => setForm({...form, dateOfBirth: e.target.value})} className="input" /></div>
                <div className="col-span-2"><label className="label">Address</label><textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} className="input" rows={2} /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">{saving ? 'Saving...' : editing ? 'Update' : 'Add Student'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
