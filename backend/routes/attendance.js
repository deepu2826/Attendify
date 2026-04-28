const express = require('express');
const router = express.Router();
const { markAttendance, getAttendance, getClassAttendance, syncOfflineAttendance, getClassStats } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', getAttendance);
router.get('/stats/:classId', getClassStats);
router.get('/:classId/:date', getClassAttendance);
router.post('/mark', authorize('admin', 'teacher'), markAttendance);
router.post('/sync', authorize('admin', 'teacher'), syncOfflineAttendance);

module.exports = router;
