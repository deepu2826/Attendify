import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 15000,
});

// Attach JWT token to every request
API.interceptors.request.use(config => {
  const token = localStorage.getItem('attendify_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
API.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('attendify_token');
      localStorage.removeItem('attendify_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// AUTH
export const login = (data) => API.post('/auth/login', data);
export const signup = (data) => API.post('/auth/signup', data);
export const getMe = () => API.get('/auth/me');
export const changePassword = (data) => API.put('/auth/change-password', data);

// STUDENTS
export const getStudents = (params) => API.get('/students', { params });
export const getStudent = (id) => API.get(`/students/${id}`);
export const createStudent = (data) => API.post('/students', data);
export const updateStudent = (id, data) => API.put(`/students/${id}`, data);
export const deleteStudent = (id) => API.delete(`/students/${id}`);
export const getStudentAttendance = (id, params) => API.get(`/students/${id}/attendance`, { params });

// CLASSES
export const getClasses = () => API.get('/classes');
export const getClass = (id) => API.get(`/classes/${id}`);
export const createClass = (data) => API.post('/classes', data);
export const updateClass = (id, data) => API.put(`/classes/${id}`, data);
export const deleteClass = (id) => API.delete(`/classes/${id}`);

// ATTENDANCE
export const markAttendance = (data) => API.post('/attendance/mark', data);
export const getAttendance = (params) => API.get('/attendance', { params });
export const getClassAttendance = (classId, date) => API.get(`/attendance/${classId}/${date}`);
export const syncOfflineAttendance = (data) => API.post('/attendance/sync', data);
export const getClassStats = (classId, params) => API.get(`/attendance/stats/${classId}`, { params });

// REPORTS
export const getDashboardStats = () => API.get('/reports/dashboard');
export const generateReport = (params) => API.get('/reports/generate', { params });
export const exportExcel = (params) => API.get('/reports/export/excel', { params, responseType: 'blob' });
export const exportPDF = (params) => API.get('/reports/export/pdf', { params, responseType: 'blob' });

// USERS
export const getUsers = (params) => API.get('/users', { params });
export const createUser = (data) => API.post('/users', data);
export const updateUser = (id, data) => API.put(`/users/${id}`, data);
export const deleteUser = (id) => API.delete(`/users/${id}`);

export default API;
