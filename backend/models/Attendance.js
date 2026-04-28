const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  status: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
  remarks: { type: String, default: '' }
});

const attendanceSchema = new mongoose.Schema({
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  subject: { type: String },
  records: [attendanceRecordSchema],
  totalPresent: { type: Number, default: 0 },
  totalAbsent: { type: Number, default: 0 },
  totalStudents: { type: Number, default: 0 },
  isSynced: { type: Boolean, default: true },
  markedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Compound index to prevent duplicate attendance for same class+date
attendanceSchema.index({ classId: 1, date: 1 }, { unique: true });

attendanceSchema.pre('save', function(next) {
  this.totalPresent = this.records.filter(r => r.status === 'present' || r.status === 'late').length;
  this.totalAbsent = this.records.filter(r => r.status === 'absent').length;
  this.totalStudents = this.records.length;
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
