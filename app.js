const express = require('express')
require('dotenv').config();
const authRoutes = require('./src/routes/auth.route');
const conversationRoutes = require('./src/routes/conversation.route')
const messageRoutes = require('./src/routes/message.route')
const errorHandler = require('./src/middlewares/errorHandler');
const authMiddleware = require('./src/middlewares/auth.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is healthy',
        timestamp: new Date(),
        uptime: process.uptime()
    });
});

// Routes.

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/conversations',authMiddleware, conversationRoutes);
app.use('/api/v1/messages',authMiddleware, messageRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false, 
        message: 'Route not found'
    });
});

// Error handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════╗
║                                           ║
║  🚀 Chat Backend Server Started           ║
║  Port: ${PORT}                                 
║  Environment: ${process.env.NODE_ENV}          
║                                           ║
║  📚 Available Routes:                      ║
║  POST   /api/v1/auth/signup              ║
║  POST   /api/v1/auth/login               ║
║  GET    /api/v1/auth/verify              ║
║  GET    /health                          ║
║                                           ║
╚═══════════════════════════════════════════╝
    `);
});