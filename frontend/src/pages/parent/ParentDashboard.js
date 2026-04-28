import React, { useEffect, useState } from 'react';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import { getStudents, getStudentAttendance, exportPDF } from '../../services/api';
import { Users, CheckCircle, AlertTriangle, Download, Calendar, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [{ to: '/parent', icon: Users, label: "My Children" }];

export default function ParentDashboard() {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selected, setSelected] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth()+1);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    // Get children by parentId
    getStudents({ search: '' })
      .then(r => {
        // Filter by parent — in real app this is done server-side
        // Here we just show all students associated with the logged-in parent
        const all = r.data.data;
        setChildren(all.slice(0, 3)); // simulate parent's children
        if (all[0]) setSelected(all[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected?._id) return;
    getStudentAttendance(selected._id, { month, year })
      .then(r => setAttendance(r.data.data))
      .catch(console.error);
  }, [selected, month, year]);

  const handleDownload = async () => {
    if (!selected?.classId?._id) { toast.error('No class info'); return; }
    setDownloading(true);
    try {
      const r = await exportPDF({ classId: selected.classId._id, startDate: `${year}-${String(month).padStart(2,'0')}-01`, endDate: new Date(year, month, 0).toISOString().slice(0,10) });
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a'); a.href=url; a.download='attendance-report.pdf'; a.click();
      toast.success('Report downloaded!');
    } catch { toast.error('Download failed'); }
    finally { setDownloading(false); }
  };

  const summary = selected?.attendanceSummary || {};
  const pct = summary.percentage || 0;
  const records = attendance?.records || [];

  return (
    <Layout navLinks={NAV} title="Parent Dashboard">
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="bg-gradient-to-r from-primary-800 to-primary-700 rounded-2xl p-6 text-white">
          <p className="text-primary-200 text-sm">Welcome,</p>
          <h2 className="text-2xl font-bold">{user?.name}</h2>
          <p className="text-primary-300 text-sm mt-1">Monitoring {children.length} child{children.length!==1?'ren':''}</p>
        </div>

        {/* Child selector */}
        {children.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {children.map(c => (
              <button key={c._id} onClick={() => setSelected(c)}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all border ${selected?._id===c._id?'bg-primary-700 text-white border-primary-700':'bg-white text-gray-700 border-gray-200 hover:border-primary-300'}`}>
                {c.name}
              </button>
            ))}
          </div>
        )}

        {selected && (
          <>
            {/* Attendance card */}
            <div className={`card border-2 ${pct>=75?'border-green-200 bg-green-50':'border-red-200 bg-red-50'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">{selected.name}</h3>
                  <p className="text-sm text-gray-500">{selected.classId ? `Grade ${selected.classId.grade} – ${selected.classId.name}` : ''} · {selected.studentId}</p>
                </div>
                <div className="text-right">
                  <div className={`text-4xl font-black ${pct>=75?'text-green-600':'text-red-600'}`}>{pct}%</div>
                  <div className={`text-xs font-medium flex items-center gap-1 justify-end mt-1 ${pct>=75?'text-green-700':'text-red-700'}`}>
                    {pct>=75?<><CheckCircle size={12}/>Eligible</>:<><AlertTriangle size={12}/>Not Eligible</>}
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                {[['Present',summary.presentDays||0,'text-green-600'],['Absent',summary.absentDays||0,'text-red-600'],['Total',summary.totalDays||0,'text-blue-600']].map(([l,v,c])=>(
                  <div key={l} className="bg-white rounded-xl py-3"><div className={`text-2xl font-bold ${c}`}>{v}</div><div className="text-xs text-gray-500">{l}</div></div>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-3 items-center">
              <select value={month} onChange={e=>setMonth(parseInt(e.target.value))} className="input text-sm w-36">
                {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(2024,i).toLocaleString('default',{month:'long'})}</option>)}
              </select>
              <select value={year} onChange={e=>setYear(parseInt(e.target.value))} className="input text-sm w-24">
                {[2023,2024,2025].map(y=><option key={y}>{y}</option>)}
              </select>
              <button onClick={handleDownload} disabled={downloading} className="btn-secondary ml-auto">
                <Download size={16} className="text-red-600"/>{downloading?'Downloading...':'Download PDF'}
              </button>
            </div>

            {/* Monthly records */}
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Calendar size={18}/>Monthly Attendance</h3>
              {records.length === 0 ? (
                <p className="text-center text-gray-400 py-8">No records for this month</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {records.map((r,i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-700">{new Date(r.date).toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short'})}</div>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${r.status==='present'?'bg-green-100 text-green-700':r.status==='absent'?'bg-red-100 text-red-700':r.status==='late'?'bg-yellow-100 text-yellow-700':'bg-gray-100 text-gray-500'}`}>{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
