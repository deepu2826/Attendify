const express = require('express');
const router = express.Router();
const { generateReport, exportExcel, exportPDF, getDashboardStats } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/dashboard', getDashboardStats);
router.get('/generate', generateReport);
router.get('/export/excel', exportExcel);
router.get('/export/pdf', exportPDF);

module.exports = router;
