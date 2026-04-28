import React, { useEffect, useState } from 'react';
import Layout from '../../components/common/Layout';
import { getStudents, getClasses } from '../../services/api';
import { BarChart2, BookOpen, GraduationCap, CheckSquare, Calendar, TrendingUp, Search, CheckCircle, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/teacher', icon: BarChart2, label: 'Dashboard' },
  { to: '/teacher/mark-attendance', icon: CheckSquare, label: 'Mark Attendance' },
  { to: '/teacher/students', icon: GraduationCap, label: 'My Students' },
  { to: '/teacher/attendance-history', icon: Calendar, label: 'Attendance History' },
  { to: '/teacher/reports', icon: TrendingUp, label: 'Reports' },
];

export default function TeacherStudents() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classFilter, setClassFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getClasses().then(r => setClasses(r.data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    getStudents({ classId: classFilter, search })
      .then(r => setStudents(r.data.data))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [classFilter, search]);

  return (
    <Layout navLinks={NAV} title="My Students">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400"/>
            <input placeholder="Search students..." value={search} onChange={e=>setSearch(e.target.value)} className="input pl-9"/>
          </div>
          <select value={classFilter} onChange={e=>setClassFilter(e.target.value)} className="input sm:w-56">
            <option value="">All My Classes</option>
            {classes.map(c=><option key={c._id} value={c._id}>Grade {c.grade} – {c.name} ({c.section})</option>)}
          </select>
        </div>

        <div className="text-sm text-gray-500">{students.length} students</div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            Array(6).fill(0).map((_,i)=><div key={i} className="card animate-pulse h-36 bg-gray-100"/>)
          ) : students.map(s => (
            <div key={s._id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-lg flex-shrink-0">{s.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 truncate">{s.name}</div>
                  <div className="text-xs text-gray-500">{s.studentId}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.classId ? `Grade ${s.classId.grade} – ${s.classId.name}` : ''}</div>
                </div>
                {s.attendanceSummary?.percentage >= 75
                  ? <span className="badge-present flex-shrink-0"><CheckCircle size={10} className="mr-1"/>OK</span>
                  : <span className="badge-absent flex-shrink-0"><AlertTriangle size={10} className="mr-1"/>Risk</span>}
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Attendance</span>
                  <span className={`font-bold ${s.attendanceSummary?.percentage>=75?'text-green-600':'text-red-600'}`}>{s.attendanceSummary?.percentage||0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className={`h-2 rounded-full transition-all ${s.attendanceSummary?.percentage>=75?'bg-green-500':'bg-red-500'}`} style={{width:`${s.attendanceSummary?.percentage||0}%`}}></div>
                </div>
                <div className="flex gap-3 mt-2 text-xs text-gray-500">
                  <span className="text-green-600 font-medium">{s.attendanceSummary?.presentDays||0} P</span>
                  <span className="text-red-600 font-medium">{s.attendanceSummary?.absentDays||0} A</span>
                  <span>{s.attendanceSummary?.totalDays||0} total</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
