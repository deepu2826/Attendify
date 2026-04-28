const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  type: { type: String, enum: ['daily', 'weekly', 'monthly', 'custom'], required: true },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  dateFrom: { type: Date, required: true },
  dateTo: { type: Date, required: true },
  data: { type: mongoose.Schema.Types.Mixed },
  format: { type: String, enum: ['json', 'pdf', 'excel'], default: 'json' },
  title: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
