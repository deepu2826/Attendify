const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  section: { type: String, required: true, trim: true },
  grade: { type: Number, required: true, min: 1, max: 12 },
  academicYear: { type: String, required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  studentCount: { type: Number, default: 0 },
  subjects: [{ type: String }],
  schedule: [{
    day: { type: String, enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] },
    startTime: String,
    endTime: String,
    subject: String
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

classSchema.virtual('fullName').get(function() {
  return `Grade ${this.grade} - ${this.name} (${this.section})`;
});

module.exports = mongoose.model('Class', classSchema);
