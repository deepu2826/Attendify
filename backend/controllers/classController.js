const Class = require('../models/Class');
const Student = require('../models/Student');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');

const getClasses = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.user.role === 'teacher') filter.teacherId = req.user._id;

  const classes = await Class.find(filter)
    .populate('teacherId', 'name email employeeId')
    .sort({ grade: 1, name: 1 });

  const classesWithCount = await Promise.all(classes.map(async cls => {
    const count = await Student.countDocuments({ classId: cls._id, isActive: true });
    return { ...cls.toObject(), studentCount: count };
  }));

  res.json({ success: true, data: classesWithCount });
});

const getClass = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id)
    .populate('teacherId', 'name email phone employeeId');
  if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
  const students = await Student.find({ classId: cls._id, isActive: true }).sort({ name: 1 });
  res.json({ success: true, data: { ...cls.toObject(), students } });
});

const createClass = asyncHandler(async (req, res) => {
  const cls = await Class.create(req.body);
  if (cls.teacherId) {
    await User.findByIdAndUpdate(cls.teacherId, { $addToSet: { assignedClasses: cls._id } });
  }
  await cls.populate('teacherId', 'name email');
  res.status(201).json({ success: true, data: cls });
});

const updateClass = asyncHandler(async (req, res) => {
  const old = await Class.findById(req.params.id);
  if (!old) return res.status(404).json({ success: false, message: 'Class not found' });

  if (old.teacherId && req.body.teacherId && old.teacherId.toString() !== req.body.teacherId) {
    await User.findByIdAndUpdate(old.teacherId, { $pull: { assignedClasses: old._id } });
    await User.findByIdAndUpdate(req.body.teacherId, { $addToSet: { assignedClasses: old._id } });
  }

  const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true })
    .populate('teacherId', 'name email');
  res.json({ success: true, data: cls });
});

const deleteClass = asyncHandler(async (req, res) => {
  await Class.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ success: true, message: 'Class deactivated' });
});

module.exports = { getClasses, getClass, createClass, updateClass, deleteClass };
