const messageRepository = require('../repositories/message.repository');
const conversationRepository = require('../repositories/conversation.repository');


 
  
  
async function verifyConversationMember(
    conversationId,
    userId
) {
    const conversation =
        await conversationRepository.getConversationDetails(
            conversationId
        );

    if (!conversation) {
        throw new Error('Conversation not found');
    }

    const isMember = conversation.members?.some(
        member => member.id === userId
    );

    if (!isMember) {
        throw new Error(
            'Not authorized to access this conversation'
        );
    }

    return conversation;
}


 
 
  
async function sendMessage(
    conversationId,
    senderId,
    content
) {
    if (!conversationId) {
        throw new Error(
            'conversationId is required'
        );
    }

    if (!content || content.trim().length === 0) {
        throw new Error(
            'Message cannot be empty'
        );
    }

    if (content.length > 4000) {
        throw new Error(
            'Message exceeds maximum length (4000 characters)'
        );
    }

    await verifyConversationMember(
        conversationId,
        senderId
    );

    return await messageRepository.createMessage(
        conversationId,
        senderId,
        content.trim()
    );
}


 
  
async function getMessages(
    conversationId,
    userId,
    limit = 50,
    offset = 0
) {
    await verifyConversationMember(
        conversationId,
        userId
    );

    return await messageRepository.getConversationMessages(
        conversationId,
        limit,
        offset
    );
}


 
 
  
async function editMessage(
    messageId,
    senderId,
    newContent
) {
    if (!newContent || newContent.trim().length === 0) {
        throw new Error(
            'Message cannot be empty'
        );
    }

    if (newContent.length > 4000) {
        throw new Error(
            'Message exceeds maximum length (4000 characters)'
        );
    }

    const message =
        await messageRepository.getMessageById(
            messageId
        );

    if (!message) {
        throw new Error(
            'Message not found'
        );
    }

    if (message.sender_id !== senderId) {
        throw new Error(
            'Can only edit your own messages'
        );
    }

    return await messageRepository.updateMessage(
        messageId,
        newContent.trim()
    );
}


 
  
async function deleteMessage(
    messageId,
    senderId
) {
    const message =
        await messageRepository.getMessageById(
            messageId
        );

    if (!message) {
        throw new Error(
            'Message not found'
        );
    }

    if (message.sender_id !== senderId) {
        throw new Error(
            'Can only delete your own messages'
        );
    }

    const deletedMessage =
        await messageRepository.deleteMessage(
            messageId
        );

    if (!deletedMessage) {
        throw new Error(
            'Message could not be deleted'
        );
    }

    return deletedMessage;
}


 
 
  
async function addReaction(
    messageId,
    userId,
    emoji
) {
    if (!emoji || emoji.trim().length === 0) {
        throw new Error(
            'Invalid emoji'
        );
    }

    const message =
        await messageRepository.getMessageById(
            messageId
        );

    if (!message) {
        throw new Error(
            'Message not found'
        );
    }

    // Important:
    // User should belong to the conversation
    await verifyConversationMember(
        message.conversation_id,
        userId
    );

    const reaction =
        await messageRepository.addReaction(
            messageId,
            userId,
            emoji.trim()
        );

    // ON CONFLICT DO NOTHING can result in no row
    if (!reaction) {
        throw new Error(
            'Reaction already exists'
        );
    }

    return reaction;
}


 
 
  
async function removeReaction(
    messageId,
    userId,
    emoji
) {
    const message =
        await messageRepository.getMessageById(
            messageId
        );

    if (!message) {
        throw new Error(
            'Message not found'
        );
    }

    await verifyConversationMember(
        message.conversation_id,
        userId
    );

    const reaction =
        await messageRepository.removeReaction(
            messageId,
            userId,
            emoji
        );

    if (!reaction) {
        throw new Error(
            'Reaction not found'
        );
    }

    return reaction;
}


 
 
  
async function markAsRead(
    conversationId,
    userId,
    messageIds
) {
    if (
        !Array.isArray(messageIds) ||
        messageIds.length === 0
    ) {
        throw new Error(
            'messageIds must be a non-empty array'
        );
    }

    if (messageIds.length > 100) {
        throw new Error(
            'Maximum 100 messages can be marked as read at once'
        );
    }

    await verifyConversationMember(
        conversationId,
        userId
    );

    return await messageRepository.markMessagesAsRead(
        messageIds,
        userId
    );
}


 
 
  
async function searchMessages(
    conversationId,
    userId,
    searchTerm
) {
    if (
        !searchTerm ||
        searchTerm.trim().length < 2
    ) {
        throw new Error(
            'Search term must be at least 2 characters'
        );
    }

    await verifyConversationMember(
        conversationId,
        userId
    );

    return await messageRepository.searchMessages(
        conversationId,
        searchTerm.trim()
    );
}


 
  
async function getUnreadCount(
    conversationId,
    userId
) {
    await verifyConversationMember(
        conversationId,
        userId
    );

    return await messageRepository.getUnreadCount(
        conversationId,
        userId
    );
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