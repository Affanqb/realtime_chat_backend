// const express = require('express')
// require('dotenv').config();
// const authRoutes = require('./src/routes/auth.route');
// const conversationRoutes = require('./src/routes/conversation.route')
// const messageRoutes = require('./src/routes/message.route')
// const errorHandler = require('./src/middlewares/errorHandler');
// const authMiddleware = require('./src/middlewares/auth.middleware');

// const app = express();
// const PORT = process.env.PORT || 3000;

// // Middleware
// app.use(express.json());

// // Health check
// app.get('/health', (req, res) => {
//     res.status(200).json({
//         success: true,
//         message: 'Server is healthy',
//         timestamp: new Date(),
//         uptime: process.uptime()
//     });
// });

// // Routes.

// app.use('/api/v1/auth', authRoutes);
// app.use('/api/v1/conversations',authMiddleware, conversationRoutes);
// app.use('/api/v1/messages',authMiddleware, messageRoutes);

// // 404 handler
// app.use((req, res) => {
//     res.status(404).json({
//         success: false, 
//         message: 'Route not found'
//     });
// });

// // Error handler
// app.use(errorHandler);

// // Start server
// app.listen(PORT, () => {
//     console.log(`
// ╔═══════════════════════════════════════════╗
// ║                                           ║
// ║  🚀 Chat Backend Server Started           ║
// ║  Port: ${PORT}                                 
// ║  Environment: ${process.env.NODE_ENV}          
// ║                                           ║
// ║  📚 Available Routes:                      ║
// ║  POST   /api/v1/auth/signup              ║
// ║  POST   /api/v1/auth/login               ║
// ║  GET    /api/v1/auth/verify              ║
// ║  GET    /health                          ║
// ║                                           ║
// ╚═══════════════════════════════════════════╝
//     `);
// });
const express = require('express');
const http = require('http');
require('dotenv').config();

const socket = require('./src/socket/socket');
const authRoutes = require('./src/routes/auth.route');
const conversationRoutes = require('./src/routes/conversation.route');
const messageRoutes = require('./src/routes/message.route');
const errorHandler = require('./src/middlewares/errorHandler');
const authMiddleware = require('./src/middlewares/auth.middleware');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Initialize Socket.io
socket.initialize(server);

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

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/conversations', authMiddleware, conversationRoutes);
app.use('/api/v1/messages', authMiddleware, messageRoutes);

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
server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║  🚀 Chat Backend - Production Ready                  ║
║  Port: ${PORT}                                            
║  Environment: ${process.env.NODE_ENV}                    
║                                                       ║
║  ✅ Features Enabled:                                ║
║  - JWT Authentication                               ║
║  - Direct Messages (1-to-1)                         ║
║  - Group Conversations                              ║
║  - Message CRUD (Create, Read, Update, Delete)      ║
║  - Emoji Reactions                                  ║
║  - Read Receipts                                    ║
║  - Real-time Socket.io                              ║
║  - Typing Indicators                                ║
║  - Presence Tracking                                ║
║                                                       ║
║  🔌 WebSocket: ws://localhost:${PORT}               
║                                                       ║
╚═══════════════════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('Shutting down gracefully...');
    server.close(() => {
        process.exit(0);
    });
});