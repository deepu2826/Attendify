import React, { useEffect, useState } from 'react';
import Layout from '../../components/common/Layout';
import { getClasses, generateReport, exportExcel, exportPDF } from '../../services/api';
import { BarChart2, GraduationCap, CheckSquare, Calendar, TrendingUp, FileSpreadsheet, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const NAV = [
  { to: '/teacher', icon: BarChart2, label: 'Dashboard' },
  { to: '/teacher/mark-attendance', icon: CheckSquare, label: 'Mark Attendance' },
  { to: '/teacher/students', icon: GraduationCap, label: 'My Students' },
  { to: '/teacher/attendance-history', icon: Calendar, label: 'Attendance History' },
  { to: '/teacher/reports', icon: TrendingUp, label: 'Reports' },
];

export default function TeacherReports() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [startDate, setStartDate] = useState(new Date(Date.now()-30*86400000).toISOString().slice(0,10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0,10));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    getClasses().then(r => { setClasses(r.data.data); if (r.data.data[0]) setClassId(r.data.data[0]._id); }).catch(console.error);
  }, []);

  const handleGenerate = async () => {
    if (!classId) { toast.error('Select a class'); return; }
    setLoading(true);
    try { const r = await generateReport({ classId, startDate, endDate }); setReport(r.data.data); }
    catch { toast.error('Failed to generate report'); }
    finally { setLoading(false); }
  };

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const fn = format==='excel' ? exportExcel : exportPDF;
      const r = await fn({ classId, startDate, endDate });
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a'); a.href=url; a.download=`report.${format==='excel'?'xlsx':'pdf'}`; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded!');
    } catch { toast.error('Export failed'); }
    finally { setExporting(''); }
  };

  const barData = report ? {
    labels: (report.students||[]).map(s=>s.name.split(' ')[0]),
    datasets: [
      { label:'Present', data:(report.students||[]).map(s=>s.present), backgroundColor:'#22c55e' },
      { label:'Absent', data:(report.students||[]).map(s=>s.absent), backgroundColor:'#ef4444' },
    ]
  } : null;

  return (
    <Layout navLinks={NAV} title="Reports">
      <div className="space-y-5">
        <div className="card">
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="label">Class</label>
              <select value={classId} onChange={e=>setClassId(e.target.value)} className="input">
                {classes.map(c=><option key={c._id} value={c._id}>Grade {c.grade} – {c.name} ({c.section})</option>)}
              </select>
            </div>
            <div><label className="label">From</label><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="input"/></div>
            <div><label className="label">To</label><input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="input"/></div>
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <button onClick={handleGenerate} disabled={loading} className="btn-primary">{loading?'Generating...':'Generate'}</button>
            {report && <>
              <button onClick={()=>handleExport('excel')} disabled={!!exporting} className="btn-secondary"><FileSpreadsheet size={16} className="text-green-600"/>{exporting==='excel'?'Exporting...':'Excel'}</button>
              <button onClick={()=>handleExport('pdf')} disabled={!!exporting} className="btn-secondary"><FileText size={16} className="text-red-600"/>{exporting==='pdf'?'Exporting...':'PDF'}</button>
            </>}
          </div>
        </div>

        {report && (
          <>
            {barData && (
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-4">Attendance Chart</h3>
                <Bar data={barData} options={{ responsive:true, plugins:{ legend:{ position:'top' } }, scales:{ y:{ beginAtZero:true } } }}/>
              </div>
            )}
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b"><h3 className="font-semibold">Student Details</h3></div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50"><tr>{['Name','Present','Absent','%','Status'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{h}</th>)}</tr></thead>
                <tbody>
                  {(report.students||[]).map(s=>(
                    <tr key={s._id} className="table-row">
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3 text-green-600 font-semibold">{s.present}</td>
                      <td className="px-4 py-3 text-red-600 font-semibold">{s.absent}</td>
                      <td className="px-4 py-3"><span className={`font-bold ${s.percentage>=75?'text-green-600':'text-red-600'}`}>{s.percentage}%</span></td>
                      <td className="px-4 py-3">
                        {s.percentage>=75 ? <span className="badge-present"><CheckCircle size={10} className="mr-1"/>Eligible</span> : <span className="badge-absent"><AlertTriangle size={10} className="mr-1"/>At Risk</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
