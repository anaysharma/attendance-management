const express = require('express');
const http = require('http');
const socketIO = require('./utils/socket');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const path = require('path');

dotenv.config();

connectDB();

const app = express();

app.use(express.json({ limit: '10mb' })); // Allow larger payload for images
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cors());

// Use morgan for HTTP request logging, stream to winston
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
socketIO.init(server);

if (process.env.NODE_ENV !== 'production') {
  server.listen(PORT, () => {
    logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
}

module.exports = app;
