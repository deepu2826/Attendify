import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import ParentDashboard from './pages/parent/ParentDashboard';
import MarkAttendance from './pages/teacher/MarkAttendance';
import StudentsPage from './pages/admin/StudentsPage';
import ClassesPage from './pages/admin/ClassesPage';
import UsersPage from './pages/admin/UsersPage';
import ReportsPage from './pages/admin/ReportsPage';
import TeacherReports from './pages/teacher/TeacherReports';
import TeacherStudents from './pages/teacher/TeacherStudents';
import AttendanceHistoryPage from './pages/teacher/AttendanceHistoryPage';
import NotFound from './pages/NotFound';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-700"></div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={`/${user.role}`} replace />;
  return children;
};

const RoleRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RoleRedirect />} />

      {/* Admin Routes */}
      <Route path="/admin" element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />
      <Route path="/admin/students" element={<PrivateRoute roles={['admin']}><StudentsPage /></PrivateRoute>} />
      <Route path="/admin/classes" element={<PrivateRoute roles={['admin']}><ClassesPage /></PrivateRoute>} />
      <Route path="/admin/users" element={<PrivateRoute roles={['admin']}><UsersPage /></PrivateRoute>} />
      <Route path="/admin/reports" element={<PrivateRoute roles={['admin']}><ReportsPage /></PrivateRoute>} />

      {/* Teacher Routes */}
      <Route path="/teacher" element={<PrivateRoute roles={['teacher']}><TeacherDashboard /></PrivateRoute>} />
      <Route path="/teacher/mark-attendance" element={<PrivateRoute roles={['teacher']}><MarkAttendance /></PrivateRoute>} />
      <Route path="/teacher/students" element={<PrivateRoute roles={['teacher']}><TeacherStudents /></PrivateRoute>} />
      <Route path="/teacher/reports" element={<PrivateRoute roles={['teacher']}><TeacherReports /></PrivateRoute>} />
      <Route path="/teacher/attendance-history" element={<PrivateRoute roles={['teacher']}><AttendanceHistoryPage /></PrivateRoute>} />

      {/* Student Routes */}
      <Route path="/student" element={<PrivateRoute roles={['student']}><StudentDashboard /></PrivateRoute>} />

      {/* Parent Routes */}
      <Route path="/parent" element={<PrivateRoute roles={['parent']}><ParentDashboard /></PrivateRoute>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{ duration: 3000, style: { borderRadius: '10px', fontFamily: 'Inter, sans-serif', fontSize: '14px' } }} />
      </Router>
    </AuthProvider>
  );
}
