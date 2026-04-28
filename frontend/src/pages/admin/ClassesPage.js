import React, { useEffect, useState, useCallback } from 'react';
import Layout from '../../components/common/Layout';
import { getClasses, createClass, updateClass, deleteClass, getUsers } from '../../services/api';
import { GraduationCap, BookOpen, UserCog, TrendingUp, Plus, Edit2, Trash2, X, Users } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/admin', icon: TrendingUp, label: 'Dashboard' },
  { to: '/admin/students', icon: GraduationCap, label: 'Students' },
  { to: '/admin/classes', icon: BookOpen, label: 'Classes' },
  { to: '/admin/users', icon: UserCog, label: 'Users' },
  { to: '/admin/reports', icon: TrendingUp, label: 'Reports' },
];

const EMPTY = { name:'', section:'Morning', grade:6, academicYear:'2024-25', teacherId:'', subjects:'' };

export default function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, tRes] = await Promise.all([getClasses(), getUsers({ role: 'teacher' })]);
      setClasses(cRes.data.data);
      setTeachers(tRes.data.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (c) => {
    setEditing(c._id);
    setForm({ name: c.name, section: c.section, grade: c.grade, academicYear: c.academicYear, teacherId: c.teacherId?._id||'', subjects: (c.subjects||[]).join(', ') });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, subjects: form.subjects.split(',').map(s=>s.trim()).filter(Boolean) };
      if (editing) { await updateClass(editing, payload); toast.success('Class updated'); }
      else { await createClass(payload); toast.success('Class created'); }
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this class?')) return;
    try { await deleteClass(id); toast.success('Class deactivated'); load(); }
    catch { toast.error('Failed'); }
  };

  return (
    <Layout navLinks={NAV} title="Classes Management">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-500">{classes.length} active classes</p>
          <button onClick={openAdd} className="btn-primary"><Plus size={16} />Add Class</button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-700"></div></div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map(cls => (
              <div key={cls._id} className="card hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="bg-primary-100 rounded-xl p-3"><BookOpen size={22} className="text-primary-700" /></div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(cls)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(cls._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 size={14} /></button>
                  </div>
                </div>
                <h3 className="font-bold text-gray-900 text-lg">Grade {cls.grade} – {cls.name}</h3>
                <p className="text-sm text-gray-500 mb-3">{cls.section} Section · {cls.academicYear}</p>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <UserCog size={14} />
                    <span>{cls.teacherId ? cls.teacherId.name : <span className="text-yellow-600 italic">No teacher assigned</span>}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Users size={14} /><span>{cls.studentCount || 0} students enrolled</span>
                  </div>
                </div>
                {cls.subjects?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {cls.subjects.slice(0,4).map(s => <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{s}</span>)}
                    {cls.subjects.length > 4 && <span className="text-xs text-gray-400">+{cls.subjects.length-4}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-lg">{editing ? 'Edit Class' : 'Add New Class'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Class Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input" placeholder="e.g. A" required /></div>
                <div><label className="label">Section *</label>
                  <select value={form.section} onChange={e=>setForm({...form,section:e.target.value})} className="input">
                    {['Morning','Afternoon','Evening'].map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
                <div><label className="label">Grade *</label>
                  <select value={form.grade} onChange={e=>setForm({...form,grade:parseInt(e.target.value)})} className="input">
                    {Array.from({length:12},(_,i)=>i+1).map(g=><option key={g} value={g}>Grade {g}</option>)}
                  </select>
                </div>
                <div><label className="label">Academic Year</label><input value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})} className="input" placeholder="2024-25" /></div>
                <div className="col-span-2"><label className="label">Assign Teacher</label>
                  <select value={form.teacherId} onChange={e=>setForm({...form,teacherId:e.target.value})} className="input">
                    <option value="">Select Teacher</option>
                    {teachers.map(t=><option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
                <div className="col-span-2"><label className="label">Subjects (comma-separated)</label><input value={form.subjects} onChange={e=>setForm({...form,subjects:e.target.value})} className="input" placeholder="Math, Science, English" /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">{saving?'Saving...':editing?'Update':'Create Class'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
