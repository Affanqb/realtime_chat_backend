const messageService = require('../services/message.service');
const {
    successResponse,
    errorResponse
} = require('../utils/response');


 
 
  
async function sendMessage(req, res, next) {
    try {
        const {
            conversationId,
            content
        } = req.body;

        const senderId = req.user.id;

        if (!conversationId) {
            return errorResponse(
                res,
                400,
                'conversationId is required'
            );
        }

        if (!content) {
            return errorResponse(
                res,
                400,
                'content is required'
            );
        }

        const message =
            await messageService.sendMessage(
                conversationId,
                senderId,
                content
            );

        return successResponse(
            res,
            201,
            'Message sent',
            message
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function getMessages(req, res, next) {
    try {
        const {
            conversationId
        } = req.params;

        const userId = req.user.id;

        const limit = Math.min(
            Math.max(
                parseInt(req.query.limit, 10) || 50,
                1
            ),
            100
        );

        const offset = Math.max(
            parseInt(req.query.offset, 10) || 0,
            0
        );

        const result =
            await messageService.getMessages(
                conversationId,
                userId,
                limit,
                offset
            );

        return successResponse(
            res,
            200,
            'Messages retrieved',
            {
                messages: result.rows,
                pagination: {
                    limit,
                    offset,
                    count: result.rowCount
                }
            }
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function editMessage(req, res, next) {
    try {
        const {
            messageId
        } = req.params;

        const {
            content
        } = req.body;

        const senderId = req.user.id;

        if (!content) {
            return errorResponse(
                res,
                400,
                'content is required'
            );
        }

        const message =
            await messageService.editMessage(
                messageId,
                senderId,
                content
            );

        return successResponse(
            res,
            200,
            'Message updated',
            message
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function deleteMessage(req, res, next) {
    try {
        const {
            messageId
        } = req.params;

        const senderId = req.user.id;

        await messageService.deleteMessage(
            messageId,
            senderId
        );

        return successResponse(
            res,
            200,
            'Message deleted'
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function addReaction(req, res, next) {
    try {
        const {
            messageId
        } = req.params;

        const {
            emoji
        } = req.body;

        const userId = req.user.id;

        if (!emoji) {
            return errorResponse(
                res,
                400,
                'emoji is required'
            );
        }

        const reaction =
            await messageService.addReaction(
                messageId,
                userId,
                emoji
            );

        return successResponse(
            res,
            201,
            'Reaction added',
            reaction
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function removeReaction(req, res, next) {
    try {
        const {
            messageId,
            emoji
        } = req.params;

        const userId = req.user.id;

        await messageService.removeReaction(
            messageId,
            userId,
            emoji
        );

        return successResponse(
            res,
            200,
            'Reaction removed'
        );

    } catch (error) {
        next(error);
    }
}


 
  
async function markAsRead(req, res, next) {
    try {
        const {
            conversationId
        } = req.params;

        const {
            messageIds
        } = req.body;

        const userId = req.user.id;

        if (!Array.isArray(messageIds)) {
            return errorResponse(
                res,
                400,
                'messageIds array required'
            );
        }

        await messageService.markAsRead(
            conversationId,
            userId,
            messageIds
        );

        return successResponse(
            res,
            200,
            'Messages marked as read'
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function searchMessages(req, res, next) {
    try {
        const {
            conversationId
        } = req.params;

        const {
            q
        } = req.query;

        const userId = req.user.id;

        if (!q) {
            return errorResponse(
                res,
                400,
                'Search query required'
            );
        }

        const result =
            await messageService.searchMessages(
                conversationId,
                userId,
                q
            );

        return successResponse(
            res,
            200,
            'Search results',
            result.rows
        );

    } catch (error) {
        next(error);
    }
}


 
 
  
async function getUnreadCount(req, res, next) {
    try {
        const {
            conversationId
        } = req.params;

        const userId = req.user.id;

        const count =
            await messageService.getUnreadCount(
                conversationId,
                userId
            );

        return successResponse(
            res,
            200,
            'Unread count retrieved',
            {
                count
            }
        );

    } catch (error) {
        next(error);
    }
}


module.exports = {
    sendMessage,
    getMessages,
    editMessage,
    deleteMessage,
    addReaction,
    removeReaction,
    markAsRead,
    searchMessages,
    getUnreadCount
};