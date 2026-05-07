const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { punchIn, punchOut, getMyAttendance, requestOvertime } = require('../controllers/attendanceController');

router.use(protect);
router.post('/punch-in', punchIn);
router.post('/punch-out', punchOut);
router.get('/me', getMyAttendance);
router.post('/overtime', requestOvertime);

module.exports = router;
