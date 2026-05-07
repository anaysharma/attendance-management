const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // Format YYYY-MM-DD
  punchInTime: { type: Date, required: true },
  punchOutTime: { type: Date },
  punchInLocation: {
    lat: { type: Number },
    lng: { type: Number }
  },
  punchOutLocation: {
    lat: { type: Number },
    lng: { type: Number }
  },
  selfieImage: { type: String, required: true }, // Base64 or URL
  punchOutSelfieImage: { type: String }, // Optional depending on requirement
  workingHours: { type: Number, default: 0 },
  status: { type: String, enum: ['Present', 'Absent', 'Half Day'], default: 'Present' },
  validationStatus: { type: String, enum: ['Pending', 'Valid', 'Invalid'], default: 'Pending' },
  validationRemarks: { type: String },
  overtimeRequested: { type: Boolean, default: false },
  overtimeHours: { type: Number, default: 0 },
  overtimeStatus: { type: String, enum: ['None', 'Pending', 'Approved', 'Rejected'], default: 'None' }
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
