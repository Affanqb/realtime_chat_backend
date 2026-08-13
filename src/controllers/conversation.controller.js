 const conversationService = require('../services/conversation.service');
const { successResponse, errorResponse } = require('../utils/response');

 
  
    async function getOrCreateDirectConversation(req, res, next) {
        try {
            const { targetUserId } = req.body;
            const currentUserId = req.user.id;

            if (!targetUserId) {
                
                return errorResponse(res,400,"targetUserId is required")
            }

            const conversation = await conversationService.getOrCreateDirectConversation(
                currentUserId,
                targetUserId
            );

           
            return successResponse(res,200,"Conversation retrived",  conversation)
        } catch (error) {
            next(error);
        }
    }

     
    async function getUserConversations(req, res, next) {
        try {
            const userId = req.user.id;
            const limit = Math.min(parseInt(req.query.limit) || 50, 100);
            const offset = parseInt(req.query.offset) || 0;

            const result = await conversationService.getUserConversations(userId, limit, offset);

        
                        return successResponse(res,200,"Conversations retrived",  result)

        } catch (error) {
            next(error);
        }
    }

  
    async function getConversation(req, res, next) {
        try {
            const { conversationId } = req.params;
            const userId = req.user.id;

            const conversation = await conversationService.getConversation(conversationId, userId);

            
                        return successResponse(res,200,"Conversation retrived",  conversation)

        } catch (error) {
            next(error);
        }
    }
 
    async function archiveConversation(req, res, next) {
        try {
            const { conversationId } = req.params;
            const userId = req.user.id;

            await conversationService.archiveConversation(conversationId, userId);

           
                        return successResponse(res,200,"Conversation archived")

        } catch (error) {
            next(error);
        }
    }

  
    async function toggleMuteConversation(req, res, next) {
        try {
            const { conversationId } = req.params;
            const userId = req.user.id;

            await conversationService.toggleMuteConversation(conversationId, userId);

        
                        return successResponse(res,200,"Mute status updated")

        } catch (error) {
            next(error);
        }
    }

    
    async function togglePinConversation(req, res, next) {
        try {
            const { conversationId } = req.params;
            const userId = req.user.id;

            await conversationService.togglePinConversation(conversationId, userId);

            res.status(200).json(
                ResponseFormatter.success('Pin status updated')
            );
                        return successResponse(res,200,"Pin Status Updated")

        } catch (error) {
            next(error);
        }
    }

   
    async function leaveConversation(req, res, next) {
        try {
            const { conversationId } = req.params;
            const userId = req.user.id;

            await conversationService.leaveConversation(conversationId, userId);

          
                        return successResponse(res,200,"Left Conversation")

        } catch (error) {
            next(error);
        }
     
}

module.exports = {leaveConversation,togglePinConversation,toggleMuteConversation, archiveConversation, getConversation, getUserConversations, getOrCreateDirectConversation }