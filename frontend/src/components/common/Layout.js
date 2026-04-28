import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { BookOpen, LogOut, Menu, X, Wifi, WifiOff, RefreshCw, Bell } from 'lucide-react';

export default function Layout({ children, navLinks, title }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { isOnline, pendingCount, isSyncing, syncPendingRecords } = useOfflineSync();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
          <div className="bg-primary-700 rounded-xl p-2"><BookOpen size={20} className="text-white" /></div>
          <div><div className="font-bold text-gray-900 text-lg">Attendify</div><div className="text-xs text-gray-500 capitalize">{user?.role} Portal</div></div>
        </div>

        {/* User Info */}
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center font-bold text-primary-700 text-sm">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0"><div className="font-medium text-sm text-gray-900 truncate">{user?.name}</div><div className="text-xs text-gray-500 truncate">{user?.email}</div></div>
          </div>
        </div>

        {/* Online status */}
        <div className="px-5 py-2 border-b border-gray-100">
          <div className={`flex items-center gap-2 text-xs ${isOnline ? 'text-green-600' : 'text-yellow-600'}`}>
            {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
            {pendingCount > 0 && (
              <button onClick={syncPendingRecords} disabled={!isOnline || isSyncing} className="ml-auto flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                <RefreshCw size={10} className={isSyncing ? 'animate-spin' : ''} />{pendingCount}
              </button>
            )}
          </div>
        </div>

        {/* Nav Links */}
        <nav className="p-3 space-y-1 flex-1">
          {navLinks.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end={to.split('/').length === 2}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-gray-100">
          <button onClick={handleLogout} className="sidebar-link w-full text-red-600 hover:bg-red-50 hover:text-red-700">
            <LogOut size={18} />Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Offline banner */}
        {!isOnline && <div className="offline-banner">📵 Offline Mode — Attendance saved locally, will sync when connected</div>}

        {/* Top bar */}
        <header className={`bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-10 ${!isOnline ? 'mt-9' : ''}`}>
          <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5 rounded-lg hover:bg-gray-100"><Menu size={20} /></button>
          <h1 className="font-semibold text-gray-900 text-lg">{title}</h1>
          <div className="ml-auto flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-gray-100 relative">
              <Bell size={18} className="text-gray-600" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-6 animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
