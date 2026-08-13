const conversationRepository = require('../repositories/conversation.repository');

 
     
    async function getOrCreateDirectConversation(currentUserId, targetUserId) {
        if (currentUserId === targetUserId) {
            throw new Error('Cannot create conversation with yourself');
        }

        const conversationId = await conversationRepository.createDirectConversation(
            currentUserId,
            targetUserId
        );

        return await conversationRepository.getConversationDetails(conversationId);
    }
 
    async function getUserConversations(userId, limit = 50, offset = 0) {
        const result = await conversationRepository.getUserConversations(userId, limit, offset);
        return {
            conversations: result.rows,
            total: result.rowCount,
            limit,
            offset
        };
    }

   
    async function getConversation(conversationId, userId) {
        const conversation = await conversationRepository.getConversationDetails(conversationId);
        
        if (!conversation) {
            throw new Error('Conversation not found');
        }

         const isMember = conversation.members?.some(m => m.id === userId);
        if (!isMember) {
            throw new Error('Not authorized to access this conversation');
        }

        return conversation;
    }

     
    async function archiveConversation(conversationId, userId) {
         const conversation = await conversationRepository.getConversationDetails(conversationId);
        const isMember = conversation.members?.some(m => m.id === userId);
        
        if (!isMember) {
            throw new Error('Not authorized');
        }

        return await conversationRepository.archiveConversation(conversationId, userId);
    }

   
    async function toggleMuteConversation(conversationId, userId) {
        const conversation = await conversationRepository.getConversationDetails(conversationId);
        const isMember = conversation.members?.some(m => m.id === userId);
        
        if (!isMember) {
            throw new Error('Not authorized');
        }

        return await conversationRepository.toggleMuteConversation(conversationId, userId);
    }

    
    async function togglePinConversation(conversationId, userId) {
        const conversation = await conversationRepository.getConversationDetails(conversationId);
        const isMember = conversation.members?.some(m => m.id === userId);
        
        if (!isMember) {
            throw new Error('Not authorized');
        }

        return await conversationRepository.togglePinConversation(conversationId, userId);
    }

   
    async function leaveConversation(conversationId, userId) {
        const conversation = await conversationRepository.getConversationDetails(conversationId);
        
        if (conversation.type !== 'GROUP') {
            throw new Error('Can only leave group conversations');
        }

        return await conversationRepository.leaveConversation(conversationId, userId);
    }
 

module.exports = {leaveConversation,toggleMuteConversation,togglePinConversation, archiveConversation,getConversation, getUserConversations,getOrCreateDirectConversation};