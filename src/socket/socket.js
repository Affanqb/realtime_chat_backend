const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;
const userSockets = {}; 

const initializeSocket = (server) => {
    io = new Server(server, {
        cors: {
   origin:'*'            
        },
        transports: ['websocket', 'polling'],
        pingInterval: 25000,
        pingTimeout: 60000
    });

     io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication error'));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-key');
            socket.userId = decoded.id;
            socket.userName = decoded.name;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

     io.on('connection', (socket) => {
        console.log(`✅ User connected: ${socket.userName} (${socket.userId})`);
        userSockets[socket.userId] = socket.id;

         socket.broadcast.emit('user-online', {
            userId: socket.userId,
            userName: socket.userName,
            timestamp: new Date()
        });

        
        socket.on('join-conversation', (data) => {
            const { conversationId } = data;
            const roomName = `conversation_${conversationId}`;

            socket.join(roomName);
            console.log(`👤 ${socket.userName} joined ${roomName}`);

            io.to(roomName).emit('user-joined', {
                userId: socket.userId,
                userName: socket.userName,
                conversationId,
                timestamp: new Date()
            });
        });

         
        socket.on('leave-conversation', (data) => {
            const { conversationId } = data;
            const roomName = `conversation_${conversationId}`;

            socket.leave(roomName);
            console.log(`👤 ${socket.userName} left ${roomName}`);

            io.to(roomName).emit('user-left', {
                userId: socket.userId,
                conversationId,
                timestamp: new Date()
            });
        });

      
        socket.on('new-message', (data) => {
            const { conversationId, messageId, content, timestamp } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('new-message', {
                id: messageId,
                conversationId,
                sender_id: socket.userId,
                sender_name: socket.userName,
                content,
                created_at: timestamp
            });

            console.log(`💬 Message in ${roomName}`);
        });

       
        socket.on('message-edited', (data) => {
            const { conversationId, messageId, content } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('message-edited', {
                messageId,
                content,
                edited_at: new Date()
            });
        });
 
        socket.on('message-deleted', (data) => {
            const { conversationId, messageId } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('message-deleted', {
                messageId,
                deleted_at: new Date()
            });
        });

         
        socket.on('typing', (data) => {
            const { conversationId } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('typing', {
                userId: socket.userId,
                userName: socket.userName,
                conversationId
            });
        });
 
        socket.on('stop-typing', (data) => {
            const { conversationId } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('stop-typing', {
                userId: socket.userId,
                conversationId
            });
        });

         
        socket.on('message-read', (data) => {
            const { conversationId, messageIds } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('message-read', {
                userId: socket.userId,
                messageIds,
                timestamp: new Date()
            });
        });

       
        socket.on('reaction-added', (data) => {
            const { conversationId, messageId, emoji } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('reaction-added', {
                messageId,
                userId: socket.userId,
                emoji,
                timestamp: new Date()
            });
        });

         
        socket.on('reaction-removed', (data) => {
            const { conversationId, messageId, emoji } = data;
            const roomName = `conversation_${conversationId}`;

            io.to(roomName).emit('reaction-removed', {
                messageId,
                userId: socket.userId,
                emoji
            });
        });

       
        socket.on('disconnect', () => {
            delete userSockets[socket.userId];
            console.log(`❌ User disconnected: ${socket.userName}`);

            socket.broadcast.emit('user-offline', {
                userId: socket.userId,
                timestamp: new Date()
            });
        });

        socket.on('error', (error) => {
            console.error('Socket error:', error);
        });
    });

    console.log('🔌 Socket.io initialized');
    return io;
};

 const emitToConversation = (conversationId, event, data) => {
    const roomName = `conversation_${conversationId}`;
    io.to(roomName).emit(event, data);
};

const emitToUser = (userId, event, data) => {
    const socketId = userSockets[userId];
    if (socketId) {
        io.to(socketId).emit(event, data);
    }
};

module.exports = {
    initialize: initializeSocket,
    emitToConversation,
    emitToUser,
    io: () => io
};