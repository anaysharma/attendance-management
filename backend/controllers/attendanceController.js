const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { getIO } = require('../utils/socket');
const moment = require('moment');

exports.punchIn = async (req, res) => {
  try {
    const { lat, lng, selfieImage } = req.body;
    const date = moment().format('YYYY-MM-DD');

    const activeSession = await Attendance.findOne({ 
      user: req.user.id, 
      $or: [{ punchOutTime: { $exists: false } }, { punchOutTime: null }] 
    });
    if (activeSession) {
      if (activeSession.date === date) {
        return res.status(400).json({ message: 'Already punched in today' });
      } else {
        return res.status(400).json({ message: `You have an active session from ${activeSession.date}. Please punch out first.` });
      }
    }

    const attendance = await Attendance.create({
      user: req.user.id,
      date,
      punchInTime: new Date(),
      punchInLocation: { lat, lng },
      selfieImage
    });

    const user = await User.findById(req.user.id);
    if (user.managerId) {
      const io = getIO();
      io.to(user.managerId.toString()).emit("notification", {
        type: "PUNCH_IN",
        userId: req.user.id,
        message: `${user.name} has punched in for ${date}.`,
      });
    }

    res.status(201).json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.punchOut = async (req, res) => {
  try {
    const { lat, lng, punchOutSelfieImage } = req.body;
    const date = moment().format('YYYY-MM-DD');

    const attendance = await Attendance.findOne({ 
      user: req.user.id, 
      $or: [{ punchOutTime: { $exists: false } }, { punchOutTime: null }] 
    }).sort({ punchInTime: -1 });
    if (!attendance) return res.status(404).json({ message: 'No active punch-in session found' });
    if (attendance.punchOutTime) return res.status(400).json({ message: 'Already punched out' });

    attendance.punchOutTime = new Date();
    attendance.punchOutLocation = { lat, lng };
    if (punchOutSelfieImage) attendance.punchOutSelfieImage = punchOutSelfieImage;

    const diffMs = attendance.punchOutTime - attendance.punchInTime;
    attendance.workingHours = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

    await attendance.save();

    const user = await User.findById(req.user.id);
    if (user.managerId) {
      const io = getIO();
      io.to(user.managerId.toString()).emit("notification", {
        type: "OVERTIME_REQUEST",
        userId: req.user.id,
        message: `${user.name} has punched out for ${attendance.date}.`,
      });
    }

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyAttendance = async (req, res) => {
  try {
    const { date, page = 1, limit = 10 } = req.query;
    let filter = { user: req.user.id };

    if (date) {
      filter.date = date;
    }

    const skip = (page - 1) * limit;
    const total = await Attendance.countDocuments(filter);
    const attendance = await Attendance.find(filter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      data: attendance,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.requestOvertime = async (req, res) => {
  try {
    const { date, hours } = req.body;
    const attendance = await Attendance.findOne({ user: req.user.id, date });
    if (!attendance) return res.status(404).json({ message: 'Attendance record not found' });
    if (attendance.overtimeRequested) return res.status(400).json({ message: 'Overtime already requested' });

    attendance.overtimeRequested = true;
    attendance.overtimeHours = hours;
    attendance.overtimeStatus = 'Pending';
    
    await attendance.save();

    const user = await User.findById(req.user.id);
    if (user.managerId) {
      const io = getIO();
      io.to(user.managerId.toString()).emit("notification", {
        type: "OVERTIME_REQUEST",
        userId: req.user.id,
        message: `${user.name} has requested overtime for ${date}.`,
      });
    }

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
