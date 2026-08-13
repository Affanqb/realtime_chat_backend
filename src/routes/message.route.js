const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const authMiddleware = require('../middlewares/auth.middleware');

 router.use(authMiddleware);
 router.post('/', messageController.sendMessage);
 router.get('/:conversationId', messageController.getMessages);
 router.get('/:conversationId/search', messageController.searchMessages);
 router.get('/:conversationId/unread', messageController.getUnreadCount);
 router.patch('/:messageId', messageController.editMessage);
 router.delete('/:messageId', messageController.deleteMessage);
 router.post('/:messageId/reactions', messageController.addReaction);
 router.delete('/:messageId/reactions/:emoji', messageController.removeReaction);
router.post('/:conversationId/read', messageController.markAsRead);

module.exports = router;