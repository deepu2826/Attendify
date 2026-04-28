import React, { useEffect, useState } from 'react';
import Layout from '../../components/common/Layout';
import { getClasses, generateReport, exportExcel, exportPDF } from '../../services/api';
import { GraduationCap, BookOpen, UserCog, TrendingUp, Download, FileSpreadsheet, FileText, BarChart2, CheckCircle, AlertTriangle } from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const NAV = [
  { to: '/admin', icon: TrendingUp, label: 'Dashboard' },
  { to: '/admin/students', icon: GraduationCap, label: 'Students' },
  { to: '/admin/classes', icon: BookOpen, label: 'Classes' },
  { to: '/admin/users', icon: UserCog, label: 'Users' },
  { to: '/admin/reports', icon: TrendingUp, label: 'Reports' },
];

export default function ReportsPage() {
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
    try {
      const r = await generateReport({ classId, startDate, endDate });
      setReport(r.data.data);
    } catch { toast.error('Failed to generate report'); }
    finally { setLoading(false); }
  };

  const handleExport = async (format) => {
    if (!classId) { toast.error('Select a class'); return; }
    setExporting(format);
    try {
      const fn = format === 'excel' ? exportExcel : exportPDF;
      const r = await fn({ classId, startDate, endDate });
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch { toast.error('Export failed'); }
    finally { setExporting(''); }
  };

  const barData = report ? {
    labels: (report.students||[]).map(s => s.name.split(' ')[0]),
    datasets: [
      { label: 'Present', data: (report.students||[]).map(s=>s.present), backgroundColor: '#22c55e' },
      { label: 'Absent', data: (report.students||[]).map(s=>s.absent), backgroundColor: '#ef4444' },
    ]
  } : null;

  const eligible = (report?.students||[]).filter(s=>s.percentage>=75).length;
  const notEligible = (report?.students||[]).length - eligible;
  const donutData = { labels: ['Eligible (≥75%)', 'Not Eligible (<75%)'], datasets: [{ data: [eligible, notEligible], backgroundColor: ['#22c55e','#ef4444'], borderWidth: 0 }] };

  return (
    <Layout navLinks={NAV} title="Reports & Analytics">
      <div className="space-y-5">
        {/* Filters */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><BarChart2 size={18}/> Generate Report</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="label">Class</label>
              <select value={classId} onChange={e=>setClassId(e.target.value)} className="input">
                <option value="">Select Class</option>
                {classes.map(c=><option key={c._id} value={c._id}>Grade {c.grade} – {c.name} ({c.section})</option>)}
              </select>
            </div>
            <div><label className="label">From Date</label><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="input" /></div>
            <div><label className="label">To Date</label><input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="input" /></div>
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <button onClick={handleGenerate} disabled={loading} className="btn-primary">{loading?'Generating...':'Generate Report'}</button>
            <button onClick={()=>handleExport('excel')} disabled={!!exporting} className="btn-secondary"><FileSpreadsheet size={16} className="text-green-600"/>{exporting==='excel'?'Exporting...':'Export Excel'}</button>
            <button onClick={()=>handleExport('pdf')} disabled={!!exporting} className="btn-secondary"><FileText size={16} className="text-red-600"/>{exporting==='pdf'?'Exporting...':'Export PDF'}</button>
          </div>
        </div>

        {/* Report Results */}
        {report && (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label:'Total Students', value:report.students?.length||0, color:'text-blue-600 bg-blue-50' },
                { label:'Total School Days', value:report.totalDays||0, color:'text-purple-600 bg-purple-50' },
                { label:'Eligible Students', value:eligible, color:'text-green-600 bg-green-50' },
                { label:'At-Risk Students', value:notEligible, color:'text-red-600 bg-red-50' },
              ].map(({label,value,color})=>(
                <div key={label} className="card p-4">
                  <p className="text-xs text-gray-500 font-medium">{label}</p>
                  <p className={`text-3xl font-bold mt-1 ${color.split(' ')[0]}`}>{value}</p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid md:grid-cols-3 gap-4">
              <div className="card md:col-span-2">
                <h3 className="font-semibold text-gray-900 mb-4">Attendance per Student</h3>
                {barData && <Bar data={barData} options={{ responsive:true, plugins:{legend:{position:'top'}}, scales:{ y:{beginAtZero:true} } }} />}
              </div>
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-4">Eligibility Distribution</h3>
                <Doughnut data={donutData} options={{ responsive:true, plugins:{ legend:{ position:'bottom' } }, cutout:'65%' }} />
                <div className="mt-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{report.students?.length>0?Math.round(eligible/report.students.length*100):0}%</div>
                  <div className="text-sm text-gray-500">Eligibility Rate</div>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Student-wise Attendance</h3></div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>{['ID','Name','Present','Absent','Total Days','Percentage','Status'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {(report.students||[]).map(s=>(
                      <tr key={s._id} className="table-row">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{s.studentId}</td>
                        <td className="px-4 py-3 font-medium">{s.name}</td>
                        <td className="px-4 py-3 text-green-600 font-semibold">{s.present}</td>
                        <td className="px-4 py-3 text-red-600 font-semibold">{s.absent}</td>
                        <td className="px-4 py-3 text-gray-600">{s.total}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${s.percentage>=75?'bg-green-500':'bg-red-500'}`} style={{width:`${s.percentage}%`}}></div></div>
                            <span className={`font-bold text-xs ${s.percentage>=75?'text-green-600':'text-red-600'}`}>{s.percentage}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {s.percentage>=75
                            ? <span className="badge-present"><CheckCircle size={10} className="mr-1"/>Eligible</span>
                            : <span className="badge-absent"><AlertTriangle size={10} className="mr-1"/>Not Eligible</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
