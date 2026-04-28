import React, { useEffect, useState } from 'react';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import { getStudentAttendance } from '../../services/api';
import { BarChart2, CheckCircle, AlertTriangle, Calendar, TrendingDown } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const NAV = [{ to: '/student', icon: BarChart2, label: 'My Attendance' }];

export default function StudentDashboard() {
  const { user, student } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (!student?._id) return;
    setLoading(true);
    getStudentAttendance(student._id, { month, year })
      .then(r => setData(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [student, month, year]);

  const summary = data?.summary || student?.attendanceSummary || {};
  const pct = summary.percentage || 0;
  const isEligible = pct >= 75;

  const records = data?.records || [];
  const chartData = {
    labels: records.slice(-15).map(r => new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })),
    datasets: [{
      label: 'Attendance',
      data: records.slice(-15).map(r => r.status === 'present' || r.status === 'late' ? 1 : 0),
      fill: true,
      borderColor: isEligible ? '#22c55e' : '#ef4444',
      backgroundColor: isEligible ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
      tension: 0.3,
      pointBackgroundColor: records.slice(-15).map(r => r.status === 'present' ? '#22c55e' : r.status === 'late' ? '#eab308' : '#ef4444'),
      pointRadius: 6,
    }]
  };

  const STATUS_COLOR = { present: 'bg-green-500', absent: 'bg-red-500', late: 'bg-yellow-500', 'no-record': 'bg-gray-200' };

  return (
    <Layout navLinks={NAV} title="My Attendance">
      <div className="space-y-6 max-w-3xl mx-auto">
        {/* Profile card */}
        <div className={`rounded-2xl p-6 text-white ${isEligible ? 'bg-gradient-to-r from-green-600 to-green-500' : 'bg-gradient-to-r from-red-600 to-red-500'}`}>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm font-medium opacity-80 mb-1">Student</div>
              <h2 className="text-2xl font-bold">{user?.name}</h2>
              <p className="text-sm opacity-80 mt-0.5">{student?.classId ? `Grade ${student.classId.grade} – ${student.classId.name} (${student.classId.section})` : ''}</p>
              <p className="text-xs opacity-70 mt-0.5">{student?.studentId}</p>
            </div>
            <div className="text-right">
              <div className="text-5xl font-black">{pct}%</div>
              <div className="text-sm font-medium opacity-90 mt-1 flex items-center gap-1 justify-end">
                {isEligible ? <><CheckCircle size={14}/>Eligible for Exams</> : <><AlertTriangle size={14}/>Not Eligible</>}
              </div>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-4">
            <div className="w-full bg-white/20 rounded-full h-2.5">
              <div className="bg-white h-2.5 rounded-full transition-all" style={{ width: `${pct}%` }}></div>
            </div>
            <div className="flex justify-between text-xs opacity-70 mt-1">
              <span>0%</span><span className="font-bold">75% Required</span><span>100%</span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Days Present', value: summary.presentDays || 0, color: 'text-green-600 bg-green-50' },
            { label: 'Days Absent', value: summary.absentDays || 0, color: 'text-red-600 bg-red-50' },
            { label: 'Total Days', value: summary.totalDays || 0, color: 'text-blue-600 bg-blue-50' },
          ].map(({ label, value, color }) => (
            <div key={label} className={`card p-4 text-center ${color.split(' ')[1]}`}>
              <div className={`text-3xl font-black ${color.split(' ')[0]}`}>{value}</div>
              <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
            </div>
          ))}
        </div>

        {/* Eligibility info */}
        {!isEligible && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="text-red-600 flex-shrink-0 mt-0.5"/>
              <div>
                <p className="font-semibold text-red-800">Attendance Below Required Limit</p>
                <p className="text-sm text-red-700 mt-1">
                  You need <strong>{75 - pct}%</strong> more attendance to be eligible. 
                  You must attend at least {Math.ceil((0.75 * (summary.totalDays||1)) - (summary.presentDays||0))} more days.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Month selector + Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Attendance Trend</h3>
            <div className="flex gap-2">
              <select value={month} onChange={e=>setMonth(parseInt(e.target.value))} className="input text-xs py-1.5 w-28">
                {Array.from({length:12},(_,i)=>(<option key={i+1} value={i+1}>{new Date(2024,i,1).toLocaleString('default',{month:'long'})}</option>))}
              </select>
              <select value={year} onChange={e=>setYear(parseInt(e.target.value))} className="input text-xs py-1.5 w-20">
                {[2023,2024,2025].map(y=><option key={y}>{y}</option>)}
              </select>
            </div>
          </div>
          {loading ? <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-700"></div></div>
            : <Line data={chartData} options={{ responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ min:0, max:1.2, ticks:{ callback: v=>v===1?'Present':v===0?'Absent':'' } } } }}/>}
        </div>

        {/* Calendar view */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Calendar size={18}/>Monthly Calendar</h3>
          <div className="grid grid-cols-7 gap-1 text-xs text-center">
            {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><div key={d} className="py-1 font-semibold text-gray-500">{d}</div>)}
            {(() => {
              const firstDay = new Date(year, month-1, 1).getDay();
              const daysInMonth = new Date(year, month, 0).getDate();
              const cells = [];
              for (let i=0; i<firstDay; i++) cells.push(<div key={`e${i}`}/>);
              for (let d=1; d<=daysInMonth; d++) {
                const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                const rec = records.find(r => r.date?.slice(0,10) === dateStr);
                const isWeekend = new Date(year,month-1,d).getDay()===0||new Date(year,month-1,d).getDay()===6;
                cells.push(
                  <div key={d} className={`aspect-square flex items-center justify-center rounded-full text-xs font-medium
                    ${isWeekend ? 'text-gray-300' : rec ? (rec.status==='present'?'bg-green-500 text-white':rec.status==='late'?'bg-yellow-400 text-white':'bg-red-500 text-white') : 'text-gray-600 hover:bg-gray-100'}`}>
                    {d}
                  </div>
                );
              }
              return cells;
            })()}
          </div>
          <div className="flex gap-4 mt-4 justify-center text-xs">
            {[['bg-green-500','Present'],['bg-red-500','Absent'],['bg-yellow-400','Late']].map(([c,l])=>(<div key={l} className="flex items-center gap-1.5"><div className={`w-3 h-3 rounded-full ${c}`}/><span className="text-gray-600">{l}</span></div>))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
