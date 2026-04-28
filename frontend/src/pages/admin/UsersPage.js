import React, { useEffect, useState, useCallback } from 'react';
import Layout from '../../components/common/Layout';
import { getUsers, createUser, deleteUser } from '../../services/api';
import { GraduationCap, BookOpen, UserCog, TrendingUp, Plus, Trash2, X, Shield, User } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/admin', icon: TrendingUp, label: 'Dashboard' },
  { to: '/admin/students', icon: GraduationCap, label: 'Students' },
  { to: '/admin/classes', icon: BookOpen, label: 'Classes' },
  { to: '/admin/users', icon: UserCog, label: 'Users' },
  { to: '/admin/reports', icon: TrendingUp, label: 'Reports' },
];

const ROLE_COLORS = { admin:'bg-purple-100 text-purple-700', teacher:'bg-blue-100 text-blue-700', student:'bg-green-100 text-green-700', parent:'bg-orange-100 text-orange-700' };
const EMPTY = { name:'', email:'', password:'', role:'teacher', phone:'' };

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await getUsers({ role: roleFilter }); setUsers(r.data.data); }
    catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, [roleFilter]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await createUser(form); toast.success('User created'); setShowModal(false); setForm(EMPTY); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this user?')) return;
    try { await deleteUser(id); toast.success('User deactivated'); load(); }
    catch { toast.error('Failed'); }
  };

  const roleCounts = users.reduce((acc, u) => { acc[u.role] = (acc[u.role]||0)+1; return acc; }, {});

  return (
    <Layout navLinks={NAV} title="User Management">
      <div className="space-y-4">
        {/* Role summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {['admin','teacher','student','parent'].map(r => (
            <div key={r} className="card p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={()=>setRoleFilter(roleFilter===r?'':r)}>
              <div className={`text-xs font-semibold uppercase px-2 py-0.5 rounded-full inline-block mb-2 ${ROLE_COLORS[r]}`}>{r}</div>
              <div className="text-2xl font-bold text-gray-900">{roleCounts[r]||0}</div>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            <select value={roleFilter} onChange={e=>setRoleFilter(e.target.value)} className="input w-40">
              <option value="">All Roles</option>
              {['admin','teacher','student','parent'].map(r=><option key={r} value={r} className="capitalize">{r}</option>)}
            </select>
          </div>
          <button onClick={()=>setShowModal(true)} className="btn-primary"><Plus size={16}/>Add User</button>
        </div>

        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>{['Name','Email','Role','Phone','Joined','Status','Actions'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7} className="py-12 text-center text-gray-400">Loading...</td></tr>
              : users.map(u=>(
                <tr key={u._id} className="table-row">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">{u.name.charAt(0)}</div>
                      <span className="font-medium">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3"><span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${ROLE_COLORS[u.role]}`}>{u.role}</span></td>
                  <td className="px-4 py-3 text-gray-600">{u.phone||'—'}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded-full ${u.isActive?'bg-green-100 text-green-700':'bg-red-100 text-red-700'}`}>{u.isActive?'Active':'Inactive'}</span></td>
                  <td className="px-4 py-3">
                    <button onClick={()=>handleDelete(u._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 size={14}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-lg">Add New User</h3>
              <button onClick={()=>setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100"><X size={18}/></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div><label className="label">Full Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input" required /></div>
              <div><label className="label">Email *</label><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="input" required /></div>
              <div><label className="label">Password *</label><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} className="input" minLength={6} required /></div>
              <div><label className="label">Role *</label>
                <select value={form.role} onChange={e=>setForm({...form,role:e.target.value})} className="input">
                  {['admin','teacher','parent'].map(r=><option key={r} value={r} className="capitalize">{r}</option>)}
                </select>
              </div>
              <div><label className="label">Phone</label><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="input" /></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">{saving?'Creating...':'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
