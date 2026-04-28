import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/common/Layout';
import { getDashboardStats } from '../../services/api';
import { Users, BookOpen, CheckCircle, AlertTriangle, TrendingUp, BarChart2, GraduationCap, UserCog } from 'lucide-react';
import { Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const NAV = [
  { to: '/admin', icon: BarChart2, label: 'Dashboard' },
  { to: '/admin/students', icon: GraduationCap, label: 'Students' },
  { to: '/admin/classes', icon: BookOpen, label: 'Classes' },
  { to: '/admin/users', icon: UserCog, label: 'Users' },
  { to: '/admin/reports', icon: TrendingUp, label: 'Reports' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardStats().then(r => setStats(r.data.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const weeklyChartData = {
    labels: stats?.weeklyTrend?.map(d => new Date(d.date).toLocaleDateString('en', { weekday: 'short', day: 'numeric' })) || [],
    datasets: [{
      label: 'Attendance %',
      data: stats?.weeklyTrend?.map(d => d.percentage) || [],
      fill: true,
      borderColor: '#1d4ed8',
      backgroundColor: 'rgba(29,78,216,0.1)',
      tension: 0.4,
      pointBackgroundColor: '#1d4ed8',
    }]
  };

  const chartOptions = { responsive: true, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { callback: v => v + '%' } } } };

  if (loading) return <Layout navLinks={NAV} title="Dashboard"><div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-700"></div></div></Layout>;

  return (
    <Layout navLinks={NAV} title="Admin Dashboard">
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Students', value: stats?.totalStudents, icon: GraduationCap, color: 'bg-blue-500', link: '/admin/students' },
            { label: 'Total Classes', value: stats?.totalClasses, icon: BookOpen, color: 'bg-purple-500', link: '/admin/classes' },
            { label: "Today's Attendance", value: `${stats?.todayPercentage || 0}%`, icon: CheckCircle, color: 'bg-green-500', sub: `${stats?.todayPresent}/${stats?.todayTotal} students` },
            { label: 'At-Risk Students', value: stats?.atRiskStudents, icon: AlertTriangle, color: 'bg-red-500', sub: 'Below 75%', link: '/admin/students' },
          ].map(({ label, value, icon: Icon, color, sub, link }) => (
            <div key={label} className="stat-card">
              <div className={`${color} rounded-xl p-3 text-white flex-shrink-0`}><Icon size={22} /></div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 font-medium">{label}</p>
                <p className="text-2xl font-bold text-gray-900">{value ?? '—'}</p>
                {sub && <p className="text-xs text-gray-400">{sub}</p>}
                {link && <Link to={link} className="text-xs text-primary-600 hover:underline">View all →</Link>}
              </div>
            </div>
          ))}
        </div>

        {/* Monthly avg + Chart */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="card md:col-span-2">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><TrendingUp size={18} /> Weekly Attendance Trend</h3>
            <Line data={weeklyChartData} options={chartOptions} />
          </div>
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Quick Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-sm text-gray-600">Monthly Avg</span>
                <span className="font-bold text-blue-700 text-lg">{stats?.monthlyAvg}%</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm text-gray-600">Present Today</span>
                <span className="font-bold text-green-700 text-lg">{stats?.todayPresent || 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <span className="text-sm text-gray-600">Absent Today</span>
                <span className="font-bold text-red-700 text-lg">{(stats?.todayTotal || 0) - (stats?.todayPresent || 0)}</span>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Link to="/admin/reports" className="btn-primary w-full justify-center text-sm">View Full Reports</Link>
              <Link to="/admin/students" className="btn-secondary w-full justify-center text-sm">Manage Students</Link>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Add Student', to: '/admin/students', icon: GraduationCap, color: 'text-blue-600 bg-blue-50' },
              { label: 'Add Class', to: '/admin/classes', icon: BookOpen, color: 'text-purple-600 bg-purple-50' },
              { label: 'Manage Users', to: '/admin/users', icon: UserCog, color: 'text-gray-600 bg-gray-50' },
              { label: 'Export Reports', to: '/admin/reports', icon: TrendingUp, color: 'text-green-600 bg-green-50' },
            ].map(({ label, to, icon: Icon, color }) => (
              <Link key={label} to={to} className={`flex flex-col items-center gap-2 p-4 rounded-xl ${color} hover:opacity-80 transition-opacity`}>
                <Icon size={24} /><span className="text-sm font-medium text-center">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
