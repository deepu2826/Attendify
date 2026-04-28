import React, { useEffect, useState } from 'react';
import Layout from '../../components/common/Layout';
import { getClasses, getAttendance } from '../../services/api';
import { BarChart2, GraduationCap, CheckSquare, Calendar, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/teacher', icon: BarChart2, label: 'Dashboard' },
  { to: '/teacher/mark-attendance', icon: CheckSquare, label: 'Mark Attendance' },
  { to: '/teacher/students', icon: GraduationCap, label: 'My Students' },
  { to: '/teacher/attendance-history', icon: Calendar, label: 'Attendance History' },
  { to: '/teacher/reports', icon: TrendingUp, label: 'Reports' },
];

export default function AttendanceHistoryPage() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    getClasses().then(r => { setClasses(r.data.data); if (r.data.data[0]) setClassId(r.data.data[0]._id); }).catch(console.error);
  }, []);

  useEffect(() => {
    if (!classId) return;
    setLoading(true);
    const start = new Date(year, month, 1).toISOString().slice(0,10);
    const end = new Date(year, month+1, 0).toISOString().slice(0,10);
    getAttendance({ classId, startDate: start, endDate: end })
      .then(r => setRecords(r.data.data))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [classId, month, year]);

  const prevMonth = () => { if (month===0) { setMonth(11); setYear(y=>y-1); } else setMonth(m=>m-1); };
  const nextMonth = () => { if (month===11) { setMonth(0); setYear(y=>y+1); } else setMonth(m=>m+1); };
  const monthName = new Date(year, month, 1).toLocaleString('default', { month:'long', year:'numeric' });

  return (
    <Layout navLinks={NAV} title="Attendance History">
      <div className="space-y-4">
        <div className="card">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <select value={classId} onChange={e=>setClassId(e.target.value)} className="input sm:w-64">
              {classes.map(c=><option key={c._id} value={c._id}>Grade {c.grade} – {c.name} ({c.section})</option>)}
            </select>
            <div className="flex items-center gap-3">
              <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100"><ChevronLeft size={18}/></button>
              <span className="font-semibold text-gray-900 min-w-[140px] text-center">{monthName}</span>
              <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-gray-100" disabled={month===new Date().getMonth()&&year===new Date().getFullYear()}><ChevronRight size={18}/></button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-700"></div></div>
        ) : records.length === 0 ? (
          <div className="card text-center py-12 text-gray-400">No attendance records for {monthName}</div>
        ) : (
          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>{['Date','Day','Present','Absent','Total','Rate'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{h}</th>)}</tr>
              </thead>
              <tbody>
                {records.map(r=>{
                  const d = new Date(r.date);
                  const pct = r.totalStudents>0 ? Math.round(r.totalPresent/r.totalStudents*100) : 0;
                  return (
                    <tr key={r._id} className="table-row">
                      <td className="px-4 py-3 font-medium">{d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</td>
                      <td className="px-4 py-3 text-gray-500">{d.toLocaleDateString('en',{weekday:'long'})}</td>
                      <td className="px-4 py-3 text-green-600 font-semibold">{r.totalPresent}</td>
                      <td className="px-4 py-3 text-red-600 font-semibold">{r.totalAbsent}</td>
                      <td className="px-4 py-3 text-gray-600">{r.totalStudents}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${pct>=75?'bg-green-500':pct>=50?'bg-yellow-500':'bg-red-500'}`} style={{width:`${pct}%`}}></div></div>
                          <span className={`font-bold text-xs ${pct>=75?'text-green-600':pct>=50?'text-yellow-600':'text-red-600'}`}>{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
