import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import { getClasses, getDashboardStats } from '../../services/api';
import { BarChart2, BookOpen, GraduationCap, ClipboardList, TrendingUp, CheckSquare, Calendar, Users, Clock } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const NAV = [
  { to: '/teacher', icon: BarChart2, label: 'Dashboard' },
  { to: '/teacher/mark-attendance', icon: CheckSquare, label: 'Mark Attendance' },
  { to: '/teacher/students', icon: GraduationCap, label: 'My Students' },
  { to: '/teacher/attendance-history', icon: Calendar, label: 'Attendance History' },
  { to: '/teacher/reports', icon: TrendingUp, label: 'Reports' },
];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getClasses(), getDashboardStats()])
      .then(([cRes, sRes]) => { setClasses(cRes.data.data); setStats(sRes.data.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const weeklyChart = {
    labels: stats?.weeklyTrend?.map(d => new Date(d.date).toLocaleDateString('en', { weekday: 'short' })) || [],
    datasets: [{ label: 'Attendance %', data: stats?.weeklyTrend?.map(d => d.percentage)||[], fill: true, borderColor: '#1d4ed8', backgroundColor: 'rgba(29,78,216,0.08)', tension: 0.4, pointBackgroundColor: '#1d4ed8' }]
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Layout navLinks={NAV} title="Teacher Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-primary-700 to-primary-600 rounded-2xl p-6 text-white">
          <h2 className="text-xl font-bold mb-1">Good {new Date().getHours()<12?'Morning':'Afternoon'}, {user?.name?.split(' ')[0]}! 👋</h2>
          <p className="text-primary-100 text-sm">{new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/teacher/mark-attendance" className="bg-white text-primary-700 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-primary-50 transition-colors flex items-center gap-2">
              <CheckSquare size={16}/>Mark Today's Attendance
            </Link>
            <Link to="/teacher/reports" className="bg-primary-800 text-white text-sm px-4 py-2 rounded-lg hover:bg-primary-900 transition-colors flex items-center gap-2">
              <TrendingUp size={16}/>View Reports
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { label: 'My Classes', value: classes.length, icon: BookOpen, color: 'bg-blue-500' },
            { label: 'My Students', value: classes.reduce((s,c)=>s+(c.studentCount||0),0), icon: Users, color: 'bg-green-500' },
            { label: "Today's Avg", value: `${stats?.todayPercentage||0}%`, icon: BarChart2, color: 'bg-purple-500' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="stat-card">
              <div className={`${color} rounded-xl p-3 text-white flex-shrink-0`}><Icon size={22}/></div>
              <div><p className="text-xs text-gray-500 font-medium">{label}</p><p className="text-2xl font-bold text-gray-900">{value}</p></div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* My Classes */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><BookOpen size={18}/>My Classes</h3>
            {loading ? <div className="text-center py-8 text-gray-400">Loading...</div>
            : classes.length === 0 ? <div className="text-center py-8 text-gray-400">No classes assigned</div>
            : <div className="space-y-3">
              {classes.map(cls => (
                <div key={cls._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary-100 rounded-lg p-2"><BookOpen size={16} className="text-primary-700"/></div>
                    <div>
                      <div className="font-medium text-sm text-gray-900">Grade {cls.grade} – {cls.name} ({cls.section})</div>
                      <div className="text-xs text-gray-500">{cls.studentCount||0} students</div>
                    </div>
                  </div>
                  <Link to={`/teacher/mark-attendance?classId=${cls._id}&date=${today}`} className="text-xs bg-primary-700 text-white px-3 py-1.5 rounded-lg hover:bg-primary-800 transition-colors">Mark</Link>
                </div>
              ))}
            </div>}
          </div>

          {/* Weekly Trend */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><TrendingUp size={18}/>This Week's Trend</h3>
            <Line data={weeklyChart} options={{ responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ min:0, max:100, ticks:{ callback: v=>v+'%' } } } }}/>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Mark Today's Attendance", to: '/teacher/mark-attendance', icon: CheckSquare, color: 'text-blue-600 bg-blue-50' },
              { label: 'View Students', to: '/teacher/students', icon: GraduationCap, color: 'text-green-600 bg-green-50' },
              { label: 'Attendance History', to: '/teacher/attendance-history', icon: Calendar, color: 'text-purple-600 bg-purple-50' },
              { label: 'Generate Reports', to: '/teacher/reports', icon: TrendingUp, color: 'text-orange-600 bg-orange-50' },
            ].map(({ label, to, icon: Icon, color }) => (
              <Link key={label} to={to} className={`flex flex-col items-center gap-2 p-4 rounded-xl ${color} hover:opacity-80 transition-opacity text-center`}>
                <Icon size={22}/><span className="text-xs font-medium">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
