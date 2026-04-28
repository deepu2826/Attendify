const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String },
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  address: { type: String },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  enrollmentDate: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
  attendanceSummary: {
    totalDays: { type: Number, default: 0 },
    presentDays: { type: Number, default: 0 },
    absentDays: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 }
  }
}, { timestamps: true });

studentSchema.methods.updateAttendanceSummary = function() {
  const total = this.attendanceSummary.presentDays + this.attendanceSummary.absentDays;
  this.attendanceSummary.totalDays = total;
  this.attendanceSummary.percentage = total > 0
    ? Math.round((this.attendanceSummary.presentDays / total) * 100)
    : 0;
};

module.exports = mongoose.model('Student', studentSchema);
