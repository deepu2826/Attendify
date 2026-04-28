import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { login as apiLogin, getMe } from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('attendify_token');
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await getMe();
      setUser(data.user);
      if (data.student) setStudent(data.student);
    } catch {
      localStorage.removeItem('attendify_token');
      localStorage.removeItem('attendify_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await apiLogin({ email, password });
    localStorage.setItem('attendify_token', data.token);
    localStorage.setItem('attendify_user', JSON.stringify(data.user));
    setUser(data.user);
    if (data.student) setStudent(data.student);
    toast.success(`Welcome back, ${data.user.name}!`);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('attendify_token');
    localStorage.removeItem('attendify_user');
    setUser(null);
    setStudent(null);
    toast.success('Logged out successfully');
  };

  return (
    <AuthContext.Provider value={{ user, student, loading, login, logout, loadUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
