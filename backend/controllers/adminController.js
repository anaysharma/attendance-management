const User = require("../models/User");
const Attendance = require('../models/Attendance');
const { getIO } = require('../utils/socket');

exports.getAllUsers = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    let filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select("-password")
      .skip(skip)
      .limit(Number(limit));

    res.json({
      data: users,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTeamAttendance = async (req, res) => {
  try {
    const { search, date, page = 1, limit = 10 } = req.query;
    let filter = {};

    if (req.user.role === "manager") {
      const teamUsers = await User.find({ managerId: req.user.id }).select("_id");
      const teamIds = teamUsers.map((u) => u._id);
      filter.user = { $in: teamIds };
    }

    if (date) {
      filter.date = date;
    }

    if (search) {
      const searchUsers = await User.find({
        name: { $regex: search, $options: "i" },
      }).select("_id");
      const searchIds = searchUsers.map((u) => u._id);
      
      if (filter.user) {
        filter.user = { $in: searchIds.filter(id => filter.user.$in.some(tid => tid.toString() === id.toString())) };
      } else {
        filter.user = { $in: searchIds };
      }
    }

    const skip = (page - 1) * limit;
    const total = await Attendance.countDocuments(filter);
    const attendance = await Attendance.find(filter)
      .populate("user", "name email")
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

exports.validateAttendance = async (req, res) => {
  try {
    const { validationStatus, validationRemarks } = req.body;
    const attendance = await Attendance.findById(req.params.id);
    
    if (!attendance) return res.status(404).json({ message: 'Attendance record not found' });
    
    // Authorization: Admin or Manager of the employee
    if (req.user.role === 'manager') {
      const employee = await User.findById(attendance.user);
      if (employee.managerId.toString() !== req.user.id.toString()) {
        return res.status(403).json({ message: 'Not authorized to validate this employee' });
      }
    }

    attendance.validationStatus = validationStatus;
    attendance.validationRemarks = validationRemarks;
    await attendance.save();

    const io = getIO();
    io.to(attendance.user.toString()).emit("notification", {
      type: "ATTENDANCE_VALIDATED",
      status: validationStatus,
      date: attendance.date,
      message: `Your attendance for ${attendance.date} has been marked as ${validationStatus}.`,
    });

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.handleOvertime = async (req, res) => {
  try {
    const { overtimeStatus } = req.body; // Approved or Rejected
    const attendance = await Attendance.findById(req.params.id);
    
    if (!attendance) return res.status(404).json({ message: 'Attendance not found' });
    
    if (req.user.role === 'manager') {
      const employee = await User.findById(attendance.user);
      if (employee.managerId.toString() !== req.user.id.toString()) {
        return res.status(403).json({ message: 'Not authorized' });
      }
    }

    attendance.overtimeStatus = overtimeStatus;
    await attendance.save();

    const io = getIO();
    io.to(attendance.user.toString()).emit("notification", {
      type: "OVERTIME_HANDLED",
      status: overtimeStatus,
      date: attendance.date,
      message: `Your overtime request for ${attendance.date} has been ${overtimeStatus}.`,
    });
    
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, managerId } = req.body;
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });
    
    const user = await User.create({ name, email, password, role, managerId });
    res.status(201).json({ _id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.assignTeam = async (req, res) => {
  try {
    const { userIds, managerId, teamName } = req.body;
    
    if (!managerId) return res.status(400).json({ message: 'Manager ID is required' });

    // Update employees
    await User.updateMany(
      { _id: { $in: userIds } },
      { $set: { managerId: managerId } }
    );

    // Update manager's team name if provided
    if (teamName) {
      await User.findByIdAndUpdate(managerId, { $set: { teamName: teamName } });
    }

    res.json({ message: 'Team assigned successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
