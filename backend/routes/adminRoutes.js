const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { getAllUsers, getTeamAttendance, validateAttendance, handleOvertime, createUser, assignTeam } = require('../controllers/adminController');

router.use(protect);
router.use(authorize('admin', 'manager'));

router.get('/users', authorize('admin'), getAllUsers);
router.post('/users', authorize('admin'), createUser);
router.get('/attendance', getTeamAttendance);
router.put('/attendance/:id/validate', validateAttendance);
router.put('/attendance/:id/overtime', handleOvertime);
router.post('/assign-team', authorize('admin'), assignTeam);

module.exports = router;
