const Student = require('../models/Student');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/students
const getStudents = asyncHandler(async (req, res) => {
  const { classId, search, page = 1, limit = 50 } = req.query;
  const filter = { isActive: true };
  if (classId) filter.classId = classId;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const total = await Student.countDocuments(filter);
  const students = await Student.find(filter)
    .populate('classId', 'name grade section')
    .populate('parentId', 'name email phone')
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ name: 1 });

  res.json({ success: true, data: students, total, page: parseInt(page), pages: Math.ceil(total / limit) });
});

// GET /api/students/:id
const getStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate('classId', 'name grade section teacherId')
    .populate('parentId', 'name email phone');
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, data: student });
});

// POST /api/students
const createStudent = asyncHandler(async (req, res) => {
  const { name, email, classId, parentId, phone, dateOfBirth, gender, address } = req.body;

  // Auto-generate studentId
  const count = await Student.countDocuments();
  const studentId = `STU${String(count + 1).padStart(4, '0')}`;

  // Create user account for student
  const userExists = await User.findOne({ email });
  let userId;
  if (!userExists) {
    const user = await User.create({ name, email, password: 'Student@123', role: 'student', phone });
    userId = user._id;
  } else {
    userId = userExists._id;
  }

  const student = await Student.create({ studentId, name, email, classId, parentId, phone, dateOfBirth, gender, address, userId });
  await student.populate('classId', 'name grade section');

  res.status(201).json({ success: true, data: student });
});

// PUT /api/students/:id
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('classId', 'name grade section');
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, data: student });
});

// DELETE /api/students/:id
const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, message: 'Student deactivated successfully' });
});

// GET /api/students/:id/attendance
const getStudentAttendance = asyncHandler(async (req, res) => {
  const { month, year } = req.query;
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const dateFilter = {};
  if (month && year) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    dateFilter.date = { $gte: start, $lte: end };
  }

  const records = await Attendance.find({ classId: student.classId, ...dateFilter })
    .select('date records totalPresent totalAbsent')
    .sort({ date: -1 });

  const studentRecords = records.map(r => {
    const rec = r.records.find(s => s.studentId.toString() === student._id.toString());
    return { date: r.date, status: rec ? rec.status : 'no-record', remarks: rec?.remarks };
  });

  res.json({ success: true, data: { student, records: studentRecords, summary: student.attendanceSummary } });
});

module.exports = { getStudents, getStudent, createStudent, updateStudent, deleteStudent, getStudentAttendance };
