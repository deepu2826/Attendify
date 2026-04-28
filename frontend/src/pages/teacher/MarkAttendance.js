import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Layout from '../../components/common/Layout';
import { getClasses, getClassAttendance, markAttendance } from '../../services/api';
import { saveOfflineAttendance, getPendingCount } from '../../utils/offlineStorage';
import { BarChart2, BookOpen, GraduationCap, CheckSquare, Calendar, TrendingUp, Check, X, Clock, Save, WifiOff, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/teacher', icon: BarChart2, label: 'Dashboard' },
  { to: '/teacher/mark-attendance', icon: CheckSquare, label: 'Mark Attendance' },
  { to: '/teacher/students', icon: GraduationCap, label: 'My Students' },
  { to: '/teacher/attendance-history', icon: Calendar, label: 'Attendance History' },
  { to: '/teacher/reports', icon: TrendingUp, label: 'Reports' },
];

const STATUS_CONFIG = {
  present: { label: 'Present', icon: Check, cls: 'bg-green-500 text-white', ring: 'ring-2 ring-green-400' },
  absent: { label: 'Absent', icon: X, cls: 'bg-red-500 text-white', ring: 'ring-2 ring-red-400' },
  late: { label: 'Late', icon: Clock, cls: 'bg-yellow-500 text-white', ring: 'ring-2 ring-yellow-400' },
};

export default function MarkAttendance() {
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(searchParams.get('classId') || '');
  const [date, setDate] = useState(searchParams.get('date') || new Date().toISOString().slice(0,10));
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingRecord, setExistingRecord] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const isOnline = navigator.onLine;

  useEffect(() => {
    getClasses().then(r => { setClasses(r.data.data); if (!classId && r.data.data[0]) setClassId(r.data.data[0]._id); }).catch(console.error);
    getPendingCount().then(setPendingCount);
  }, []);

  const loadClassData = useCallback(async () => {
    if (!classId || !date) return;
    setLoading(true);
    try {
      const r = await getClassAttendance(classId, date);
      setStudents(r.data.data.students || []);
      const existing = r.data.data.attendance;
      setExistingRecord(existing);
      if (existing?.records?.length > 0) {
        const map = {};
        existing.records.forEach(rec => { map[rec.studentId?._id || rec.studentId] = rec.status; });
        setAttendance(map);
      } else {
        const def = {};
        (r.data.data.students||[]).forEach(s => { def[s._id] = 'present'; });
        setAttendance(def);
      }
    } catch { toast.error('Failed to load class data'); }
    finally { setLoading(false); }
  }, [classId, date]);

  useEffect(() => { loadClassData(); }, [loadClassData]);

  const setStatus = (studentId, status) => setAttendance(prev => ({ ...prev, [studentId]: status }));

  const markAll = (status) => {
    const all = {};
    students.forEach(s => { all[s._id] = status; });
    setAttendance(all);
  };

  const handleSave = async () => {
    if (students.length === 0) { toast.error('No students in this class'); return; }
    setSaving(true);
    const records = students.map(s => ({ studentId: s._id, status: attendance[s._id] || 'absent', remarks: '' }));
    const payload = { classId, date, records };

    if (!isOnline) {
      try {
        const localId = await saveOfflineAttendance(payload);
        setPendingCount(await getPendingCount());
        toast.success('💾 Saved offline! Will sync when connected.', { duration: 4000 });
      } catch { toast.error('Failed to save offline'); }
      finally { setSaving(false); }
      return;
    }

    try {
      await markAttendance(payload);
      toast.success(`✅ Attendance marked for ${students.length} students!`);
      loadClassData();
    } catch (err) {
      if (!navigator.onLine) {
        await saveOfflineAttendance(payload);
        toast.success('💾 Saved offline!');
      } else {
        toast.error(err.response?.data?.message || 'Failed to save');
      }
    } finally { setSaving(false); }
  };

  const present = Object.values(attendance).filter(s => s === 'present').length;
  const absent = Object.values(attendance).filter(s => s === 'absent').length;
  const late = Object.values(attendance).filter(s => s === 'late').length;

  return (
    <Layout navLinks={NAV} title="Mark Attendance">
      <div className="space-y-4 max-w-4xl mx-auto">
        {/* Offline warning */}
        {!isOnline && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center gap-3">
            <WifiOff size={20} className="text-yellow-600 flex-shrink-0"/>
            <div><p className="font-medium text-yellow-800 text-sm">Offline Mode</p><p className="text-yellow-700 text-xs">Attendance will be saved locally and synced when you reconnect.</p></div>
            {pendingCount > 0 && <span className="ml-auto bg-yellow-200 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">{pendingCount} pending</span>}
          </div>
        )}

        {/* Controls */}
        <div className="card">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Select Class</label>
              <select value={classId} onChange={e => setClassId(e.target.value)} className="input">
                <option value="">Choose a class</option>
                {classes.map(c => <option key={c._id} value={c._id}>Grade {c.grade} – {c.name} ({c.section}) · {c.studentCount||0} students</option>)}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} max={new Date().toISOString().slice(0,10)} className="input"/>
            </div>
          </div>
        </div>

        {/* Summary bar */}
        {students.length > 0 && (
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex gap-3">
              <span className="flex items-center gap-1.5 bg-green-100 text-green-700 text-sm font-semibold px-3 py-1.5 rounded-full"><Check size={14}/>{present} Present</span>
              <span className="flex items-center gap-1.5 bg-red-100 text-red-700 text-sm font-semibold px-3 py-1.5 rounded-full"><X size={14}/>{absent} Absent</span>
              <span className="flex items-center gap-1.5 bg-yellow-100 text-yellow-700 text-sm font-semibold px-3 py-1.5 rounded-full"><Clock size={14}/>{late} Late</span>
            </div>
            <div className="ml-auto flex gap-2">
              <button onClick={() => markAll('present')} className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg font-medium hover:bg-green-200">All Present</button>
              <button onClick={() => markAll('absent')} className="text-xs bg-red-100 text-red-700 px-3 py-1.5 rounded-lg font-medium hover:bg-red-200">All Absent</button>
            </div>
          </div>
        )}

        {/* Existing record notice */}
        {existingRecord && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-2 text-blue-800 text-sm">
            <RefreshCw size={16}/> Editing existing record for {new Date(date).toLocaleDateString('en-IN', { dateStyle:'long' })}
          </div>
        )}

        {/* Student List */}
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-700"></div></div>
        ) : students.length === 0 && classId ? (
          <div className="card text-center py-12 text-gray-400">No students enrolled in this class</div>
        ) : students.length > 0 ? (
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-3 bg-gray-50 border-b flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">{students.length} Students</span>
              <span className="text-xs text-gray-500">{Math.round((present/students.length)*100)||0}% attendance rate</span>
            </div>
            <div className="divide-y divide-gray-100">
              {students.map((student, idx) => {
                const status = attendance[student._id] || 'absent';
                return (
                  <div key={student._id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50">
                    <span className="text-xs text-gray-400 w-6">{idx+1}</span>
                    <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">
                      {student.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 text-sm">{student.name}</div>
                      <div className="text-xs text-gray-400">{student.studentId}</div>
                    </div>
                    <div className="flex gap-2">
                      {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                        const Icon = cfg.icon;
                        return (
                          <button key={key} onClick={() => setStatus(student._id, key)}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${status === key ? `${cfg.cls} ${cfg.ring} border-transparent` : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                            <Icon size={12}/><span className="hidden sm:inline">{cfg.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Save button */}
        {students.length > 0 && (
          <div className="flex justify-end">
            <button onClick={handleSave} disabled={saving} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white transition-all ${isOnline ? 'bg-primary-700 hover:bg-primary-800' : 'bg-yellow-600 hover:bg-yellow-700'}`}>
              {saving ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>Saving...</>
                : <><Save size={16}/>{isOnline ? 'Save Attendance' : 'Save Offline'}</>}
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
