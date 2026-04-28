import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, BookOpen, Wifi, WifiOff } from 'lucide-react';

const DEMO_CREDS = [
  { role: 'Admin', email: 'admin@attendify.com', password: 'Admin@123', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { role: 'Teacher', email: 'rajesh@attendify.com', password: 'Teacher@123', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { role: 'Student', email: 'student@attendify.com', password: 'Student@123', color: 'bg-green-100 text-green-800 border-green-200' },
  { role: 'Parent', email: 'parent.1@gmail.com', password: 'Parent@123', color: 'bg-orange-100 text-orange-800 border-orange-200' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(`/${user.role}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (cred) => { setEmail(cred.email); setPassword(cred.password); };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center">
        {/* Left Side - Branding */}
        <div className="text-white space-y-6 hidden md:block">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 rounded-2xl p-3"><BookOpen size={32} className="text-white" /></div>
            <div><h1 className="text-4xl font-bold">Attendify</h1><p className="text-primary-200 text-sm">School Attendance System</p></div>
          </div>
          <p className="text-primary-100 text-lg leading-relaxed">Empowering rural schools with digital attendance management. Works offline — syncs when connected.</p>
          <div className="grid grid-cols-2 gap-3">
            {[['100+', 'Students'], ['5', 'Classes'], ['60+', 'Days Tracked'], ['4', 'User Roles']].map(([n,l]) => (
              <div key={l} className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold">{n}</div><div className="text-primary-200 text-sm">{l}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-primary-200 text-sm">
            {navigator.onLine ? <><Wifi size={16} /><span>Online Mode</span></> : <><WifiOff size={16} /><span>Offline Mode Active</span></>}
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-2 mb-6 md:hidden">
            <BookOpen size={24} className="text-primary-700" />
            <span className="text-xl font-bold text-primary-800">Attendify</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Welcome back</h2>
          <p className="text-gray-500 text-sm mb-6">Sign in to your account</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="you@school.edu" required />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} className="input pr-10" placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
              {loading ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>Signing in...</> : 'Sign In'}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6">
            <p className="text-xs text-gray-500 text-center mb-3">— Quick Demo Access —</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_CREDS.map(cred => (
                <button key={cred.role} onClick={() => fillDemo(cred)}
                  className={`text-xs px-3 py-2 rounded-lg border font-medium transition-all hover:opacity-80 ${cred.color}`}>
                  {cred.role}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 text-center mt-2">Click a role to fill credentials</p>
          </div>
        </div>
      </div>
    </div>
  );
}
