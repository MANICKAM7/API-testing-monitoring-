const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const dns = require('dns');


dotenv.config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const apiRoutes = require('./routes/apiRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const testingRoutes = require('./routes/testingRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { startMonitoringCron } = require('./services/monitorService');

const app = express();



dns.setServers(["8.8.8.8", "8.8.4.4"]);

// CORS configuration
app.use(
  cors({
     origin: [
        'http://localhost:5173',
        'https://apitestandmoniter.netlify.app'
    ],
    credentials: true,
  })
);

// Core middleware
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'APIWatch server is running.',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/apis', apiRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/testing', testingRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startMonitoringCron();

  app.listen(PORT, () => {
    console.log(`APIWatch backend running on port ${PORT}`);
  });
};

startServer();
