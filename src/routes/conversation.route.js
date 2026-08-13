const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversation.controller');
const authMiddleware = require('../middlewares/auth.middleware');

 router.use(authMiddleware);
 router.post('/direct', conversationController.getOrCreateDirectConversation);
 router.get('/', conversationController.getUserConversations);
 router.get('/:conversationId', conversationController.getConversation);
 router.patch('/:conversationId/archive', conversationController.archiveConversation);
 router.patch('/:conversationId/mute', conversationController.toggleMuteConversation);
 router.patch('/:conversationId/pin', conversationController.togglePinConversation);
 router.delete('/:conversationId/leave', conversationController.leaveConversation);

module.exports = router;