const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { asyncHandler } = require('../middleware/errorHandler');

// POST /api/attendance/mark
const markAttendance = asyncHandler(async (req, res) => {
  const { classId, date, records, subject } = req.body;
  const teacherId = req.user._id;

  const attendanceDate = new Date(date);
  attendanceDate.setHours(0, 0, 0, 0);

  let attendance = await Attendance.findOne({ classId, date: attendanceDate });

  if (attendance) {
    attendance.records = records;
    attendance.subject = subject;
    attendance.teacherId = teacherId;
    attendance.isSynced = true;
  } else {
    attendance = new Attendance({ classId, teacherId, date: attendanceDate, records, subject, isSynced: true });
  }

  await attendance.save();

  // Update each student's summary
  for (const rec of records) {
    const student = await Student.findById(rec.studentId);
    if (!student) continue;
    const allRecords = await Attendance.find({ classId, 'records.studentId': rec.studentId });
    let present = 0, absent = 0;
    for (const a of allRecords) {
      const r = a.records.find(r => r.studentId.toString() === rec.studentId.toString());
      if (r) {
        if (r.status === 'present' || r.status === 'late') present++;
        else if (r.status === 'absent') absent++;
      }
    }
    student.attendanceSummary.presentDays = present;
    student.attendanceSummary.absentDays = absent;
    student.updateAttendanceSummary();
    await student.save();
  }

  await attendance.populate('classId', 'name grade section');
  res.status(201).json({ success: true, data: attendance, message: 'Attendance marked successfully' });
});

// GET /api/attendance
const getAttendance = asyncHandler(async (req, res) => {
  const { classId, date, startDate, endDate, page = 1, limit = 30 } = req.query;
  const filter = {};
  if (classId) filter.classId = classId;
  if (date) {
    const d = new Date(date); d.setHours(0,0,0,0);
    filter.date = d;
  } else if (startDate && endDate) {
    filter.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }

  const total = await Attendance.countDocuments(filter);
  const records = await Attendance.find(filter)
    .populate('classId', 'name grade section')
    .populate('teacherId', 'name email')
    .populate('records.studentId', 'name studentId')
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ date: -1 });

  res.json({ success: true, data: records, total });
});

// GET /api/attendance/:classId/:date
const getClassAttendance = asyncHandler(async (req, res) => {
  const { classId, date } = req.params;
  const d = new Date(date); d.setHours(0,0,0,0);

  const attendance = await Attendance.findOne({ classId, date: d })
    .populate('records.studentId', 'name studentId');

  const students = await Student.find({ classId, isActive: true }).sort({ name: 1 });

  res.json({ success: true, data: { attendance, students } });
});

// POST /api/attendance/sync - Sync offline records
const syncOfflineAttendance = asyncHandler(async (req, res) => {
  const { offlineRecords } = req.body;
  const results = [];

  for (const record of offlineRecords) {
    try {
      const { classId, date, records, subject } = record;
      const attendanceDate = new Date(date); attendanceDate.setHours(0,0,0,0);
      const existing = await Attendance.findOne({ classId, date: attendanceDate });
      if (!existing) {
        const att = await Attendance.create({ classId, teacherId: req.user._id, date: attendanceDate, records, subject, isSynced: true });
        results.push({ id: record.localId, status: 'synced', attendanceId: att._id });
      } else {
        results.push({ id: record.localId, status: 'already_exists', attendanceId: existing._id });
      }
    } catch (e) {
      results.push({ id: record.localId, status: 'error', error: e.message });
    }
  }

  res.json({ success: true, results });
});

// GET /api/attendance/stats/:classId
const getClassStats = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  const { month, year } = req.query;

  const start = new Date(year || new Date().getFullYear(), (month || new Date().getMonth() + 1) - 1, 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59);

  const records = await Attendance.find({ classId, date: { $gte: start, $lte: end } });
  const totalDays = records.length;
  const avgAttendance = totalDays > 0
    ? Math.round(records.reduce((sum, r) => sum + (r.totalPresent / (r.totalStudents || 1)) * 100, 0) / totalDays)
    : 0;

  const dailyTrend = records.map(r => ({
    date: r.date,
    present: r.totalPresent,
    absent: r.totalAbsent,
    percentage: r.totalStudents > 0 ? Math.round((r.totalPresent / r.totalStudents) * 100) : 0
  }));

  res.json({ success: true, data: { totalDays, avgAttendance, dailyTrend } });
});

module.exports = { markAttendance, getAttendance, getClassAttendance, syncOfflineAttendance, getClassStats };
