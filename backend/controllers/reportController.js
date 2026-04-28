const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Class = require('../models/Class');
const { asyncHandler } = require('../middleware/errorHandler');

const getReportData = async (classId, studentId, startDate, endDate) => {
  const filter = {};
  if (classId) filter.classId = classId;
  filter.date = { $gte: new Date(startDate), $lte: new Date(endDate) };

  const attendanceRecords = await Attendance.find(filter)
    .populate('classId', 'name grade section')
    .sort({ date: 1 });

  if (studentId) {
    const student = await Student.findById(studentId).populate('classId', 'name grade section');
    const records = attendanceRecords.map(a => {
      const rec = a.records.find(r => r.studentId.toString() === studentId);
      return { date: a.date, status: rec?.status || 'no-record' };
    });
    const present = records.filter(r => r.status === 'present' || r.status === 'late').length;
    const total = records.filter(r => r.status !== 'no-record').length;
    return { student, records, summary: { total, present, absent: total - present, percentage: total > 0 ? Math.round(present/total*100) : 0 } };
  }

  // Class-level report
  const students = await Student.find({ classId, isActive: true }).sort({ name: 1 });
  const studentStats = students.map(s => {
    let present = 0, absent = 0;
    for (const a of attendanceRecords) {
      const rec = a.records.find(r => r.studentId.toString() === s._id.toString());
      if (rec) { if (rec.status === 'present' || rec.status === 'late') present++; else absent++; }
    }
    const total = present + absent;
    return { ...s.toObject(), present, absent, total, percentage: total > 0 ? Math.round(present/total*100) : 0 };
  });

  return { students: studentStats, totalDays: attendanceRecords.length, attendanceRecords };
};

// GET /api/reports/generate
const generateReport = asyncHandler(async (req, res) => {
  const { classId, studentId, startDate, endDate, type = 'daily' } = req.query;
  const data = await getReportData(classId, studentId, startDate || new Date(Date.now() - 30*86400000), endDate || new Date());
  res.json({ success: true, data, type });
});

// GET /api/reports/export/excel
const exportExcel = asyncHandler(async (req, res) => {
  const ExcelJS = require('exceljs');
  const { classId, startDate, endDate } = req.query;
  const data = await getReportData(classId, null, startDate || new Date(Date.now() - 30*86400000), endDate || new Date());

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Attendance Report');

  sheet.addRow(['Attendify - Attendance Report']);
  sheet.addRow([`Generated: ${new Date().toLocaleDateString()}`]);
  sheet.addRow([]);

  const cls = await Class.findById(classId);
  if (cls) sheet.addRow([`Class: Grade ${cls.grade} - ${cls.name} (${cls.section})`]);

  sheet.addRow([]);
  const headers = ['Student ID', 'Name', 'Total Days', 'Present', 'Absent', 'Percentage', 'Status'];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E40AF' } };
    cell.font = { color: { argb: 'FFFFFF' }, bold: true };
    cell.alignment = { horizontal: 'center' };
  });

  for (const s of data.students || []) {
    const row = sheet.addRow([s.studentId, s.name, s.total, s.present, s.absent, `${s.percentage}%`, s.percentage >= 75 ? 'Eligible' : 'Not Eligible']);
    if (s.percentage < 75) row.getCell(7).font = { color: { argb: 'DC2626' } };
    else row.getCell(7).font = { color: { argb: '16A34A' } };
  }

  sheet.columns.forEach(col => col.width = 18);

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=attendance-report.xlsx');
  await workbook.xlsx.write(res);
  res.end();
});

// GET /api/reports/export/pdf
const exportPDF = asyncHandler(async (req, res) => {
  const PDFDocument = require('pdfkit');
  const { classId, startDate, endDate } = req.query;
  const data = await getReportData(classId, null, startDate || new Date(Date.now() - 30*86400000), endDate || new Date());
  const cls = await Class.findById(classId);

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=attendance-report.pdf');
  doc.pipe(res);

  doc.fontSize(24).fillColor('#1E40AF').text('Attendify', { align: 'center' });
  doc.fontSize(14).fillColor('#374151').text('Attendance Management System', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Report Generated: ${new Date().toLocaleDateString()}`, { align: 'right' });
  if (cls) doc.text(`Class: Grade ${cls.grade} - ${cls.name} (${cls.section})`);
  doc.text(`Period: ${new Date(startDate || Date.now() - 30*86400000).toLocaleDateString()} - ${new Date(endDate || Date.now()).toLocaleDateString()}`);
  doc.moveDown();

  doc.fontSize(11).fillColor('#1E40AF').text('Student Attendance Summary', { underline: true });
  doc.moveDown(0.5);

  const colWidths = [80, 130, 70, 60, 60, 70, 80];
  const headers = ['Student ID', 'Name', 'Total', 'Present', 'Absent', 'Percentage', 'Eligibility'];
  let x = 50;
  doc.fontSize(9).fillColor('white');
  doc.rect(50, doc.y, 490, 18).fill('#1E40AF');
  let y = doc.y - 18 + 4;
  headers.forEach((h, i) => { doc.fillColor('white').text(h, x + 2, y, { width: colWidths[i] - 4 }); x += colWidths[i]; });
  doc.moveDown(0.5);

  (data.students || []).forEach((s, idx) => {
    x = 50;
    const rowY = doc.y;
    if (idx % 2 === 0) doc.rect(50, rowY, 490, 16).fill('#F3F4F6');
    const cols = [s.studentId, s.name, s.total, s.present, s.absent, `${s.percentage}%`, s.percentage >= 75 ? 'Eligible' : 'Not Eligible'];
    cols.forEach((c, i) => {
      doc.fillColor(i === 6 ? (s.percentage >= 75 ? '#16A34A' : '#DC2626') : '#374151')
        .fontSize(8).text(String(c), x + 2, rowY + 3, { width: colWidths[i] - 4 });
      x += colWidths[i];
    });
    doc.moveDown(0.6);
  });

  doc.end();
});

// GET /api/reports/dashboard
const getDashboardStats = asyncHandler(async (req, res) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [totalStudents, totalClasses, todayAttendance, monthAttendance] = await Promise.all([
    Student.countDocuments({ isActive: true }),
    Class.countDocuments({ isActive: true }),
    Attendance.find({ date: today }),
    Attendance.find({ date: { $gte: monthStart } })
  ]);

  const todayPresent = todayAttendance.reduce((sum, a) => sum + a.totalPresent, 0);
  const todayTotal = todayAttendance.reduce((sum, a) => sum + a.totalStudents, 0);
  const monthlyAvg = monthAttendance.length > 0
    ? Math.round(monthAttendance.reduce((sum, a) => sum + (a.totalStudents > 0 ? a.totalPresent/a.totalStudents*100 : 0), 0) / monthAttendance.length)
    : 0;

  const atRiskStudents = await Student.countDocuments({ 'attendanceSummary.percentage': { $lt: 75, $gt: 0 }, isActive: true });
  const weekStart = new Date(today); weekStart.setDate(today.getDate() - 6);
  const weeklyTrend = await Attendance.aggregate([
    { $match: { date: { $gte: weekStart } } },
    { $group: { _id: '$date', present: { $sum: '$totalPresent' }, total: { $sum: '$totalStudents' } } },
    { $sort: { _id: 1 } }
  ]);

  res.json({
    success: true,
    data: {
      totalStudents, totalClasses,
      todayPresent, todayTotal,
      todayPercentage: todayTotal > 0 ? Math.round(todayPresent/todayTotal*100) : 0,
      monthlyAvg, atRiskStudents,
      weeklyTrend: weeklyTrend.map(d => ({
        date: d._id,
        percentage: d.total > 0 ? Math.round(d.present/d.total*100) : 0,
        present: d.present, total: d.total
      }))
    }
  });
});

module.exports = { generateReport, exportExcel, exportPDF, getDashboardStats };
