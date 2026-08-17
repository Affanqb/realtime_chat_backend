const messageRepository =
    require('../repositories/message.repository');

const conversationRepository =
    require('../repositories/conversation.repository');

const redisRepository =
    require('../repositories/redis.repository');




const MESSAGE_CACHE_TTL = 300;

const MESSAGE_LIST_CACHE_TTL = 60;

const REACTION_CACHE_TTL = 300;

const UNREAD_CACHE_TTL = 30;




function getMessageCacheKey(messageId) {

    return `message:${messageId}`;

}



function getConversationMessagesCacheKey(
    conversationId,
    limit,
    offset
) {

    return `conversation:${conversationId}:messages:${limit}:${offset}`;

}



function getReactionCacheKey(messageId) {

    return `message:${messageId}:reactions`;

}



function getUnreadCacheKey(
    conversationId,
    userId
) {

    return `conversation:${conversationId}:unread:${userId}`;

}




async function verifyConversationMember(
    conversationId,
    userId
) {

    const conversation =
        await conversationRepository.getConversationDetails(
            conversationId
        );


    if (!conversation) {

        throw new Error(
            'Conversation not found'
        );

    }


    const isMember =
        conversation.members?.some(
            member =>
                member.id === userId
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


    if (
        !content ||
        content.trim().length === 0
    ) {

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


    const message =
        await messageRepository.createMessage(
            conversationId,
            senderId,
            content.trim()
        );



    try {

        await deleteConversationMessageCaches(
            conversationId
        );

    } catch (redisError) {

        console.error(
            'Redis cache invalidation failed:',
            redisError.message
        );

    }


    return message;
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


    const cacheKey =
        getConversationMessagesCacheKey(
            conversationId,
            limit,
            offset
        );


    /*
    |--------------------------------------------------------------------------
    | 1. Try Redis
    |--------------------------------------------------------------------------
    */

    try {

        const cachedMessages =
            await redisRepository.getValue(
                cacheKey
            );


        if (cachedMessages) {

            console.log(
                'Redis cache HIT:',
                cacheKey
            );


            return {

                rows: cachedMessages,

                rowCount:
                    cachedMessages.length

            };

        }


        console.log(
            'Redis cache MISS:',
            cacheKey
        );


    } catch (redisError) {

        console.error(
            'Redis GET failed:',
            redisError.message
        );

    }



    /*
    |--------------------------------------------------------------------------
    | 2. Redis miss -> PostgreSQL
    |--------------------------------------------------------------------------
    */

    const result =
        await messageRepository.getConversationMessages(
            conversationId,
            limit,
            offset
        );


    /*
    |--------------------------------------------------------------------------
    | 3. Store result in Redis
    |--------------------------------------------------------------------------
    */

    try {

        await redisRepository.setValue(
            cacheKey,
            result.rows,
            MESSAGE_LIST_CACHE_TTL
        );

    } catch (redisError) {

        console.error(
            'Redis SET failed:',
            redisError.message
        );

    }


    return result;
}



async function getMessageById(
    messageId
) {

    const cacheKey =
        getMessageCacheKey(
            messageId
        );



    const message =
        await messageRepository.getMessageById(
            messageId
        );


    if (!message) {

        return null;

    }


    try {

        await redisRepository.setValue(
            cacheKey,
            message,
            MESSAGE_CACHE_TTL
        );

    } catch (redisError) {

        console.error(
            'Redis SET failed:',
            redisError.message
        );

    }


    return message;
}




async function editMessage(
    messageId,
    senderId,
    newContent
) {

    if (
        !newContent ||
        newContent.trim().length === 0
    ) {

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
        await getMessageById(
            messageId
        );


    if (!message) {

        throw new Error(
            'Message not found'
        );

    }


    if (
        message.sender_id !== senderId
    ) {

        throw new Error(
            'Can only edit your own messages'
        );

    }


    const updatedMessage =
        await messageRepository.updateMessage(
            messageId,
            newContent.trim()
        );


    if (!updatedMessage) {

        throw new Error(
            'Message could not be updated'
        );

    }


    try {

        await redisRepository.setValue(
            getMessageCacheKey(messageId),
            updatedMessage,
            MESSAGE_CACHE_TTL
        );


        await deleteConversationMessageCaches(
            message.conversation_id
        );


    } catch (redisError) {

        console.error(
            'Redis cache update failed:',
            redisError.message
        );

    }


    return updatedMessage;
}




async function deleteMessage(
    messageId,
    senderId
) {

    const message =
        await getMessageById(
            messageId
        );


    if (!message) {

        throw new Error(
            'Message not found'
        );

    }


    if (
        message.sender_id !== senderId
    ) {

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



    try {

        await redisRepository.deleteValue(
            getMessageCacheKey(messageId)
        );


        await deleteConversationMessageCaches(
            message.conversation_id
        );


        await redisRepository.deleteValue(
            getReactionCacheKey(messageId)
        );


    } catch (redisError) {

        console.error(
            'Redis cache invalidation failed:',
            redisError.message
        );

    }


    return deletedMessage;
}

async function addReaction(
    messageId,
    userId,
    emoji
) {

    if (
        !emoji ||
        emoji.trim().length === 0
    ) {

        throw new Error(
            'Invalid emoji'
        );

    }


    const message =
        await getMessageById(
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
        await messageRepository.addReaction(
            messageId,
            userId,
            emoji.trim()
        );


    if (!reaction) {

        throw new Error(
            'Reaction already exists'
        );

    }

    try {

        await redisRepository.deleteValue(
            getReactionCacheKey(
                messageId
            )
        );


        await deleteConversationMessageCaches(
            message.conversation_id
        );


    } catch (redisError) {

        console.error(
            'Redis cache invalidation failed:',
            redisError.message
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
        await getMessageById(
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


    try {

        await redisRepository.deleteValue(
            getReactionCacheKey(
                messageId
            )
        );


        await deleteConversationMessageCaches(
            message.conversation_id
        );


    } catch (redisError) {

        console.error(
            'Redis cache invalidation failed:',
            redisError.message
        );

    }


    return reaction;
}



async function getMessageReactions(
    messageId
) {

    const message =
        await getMessageById(
            messageId
        );


    if (!message) {

        throw new Error(
            'Message not found'
        );

    }


    const cacheKey =
        getReactionCacheKey(
            messageId
        );




    try {

        const cachedReactions =
            await redisRepository.getValue(
                cacheKey
            );


        if (cachedReactions) {

            console.log(
                'Redis reaction cache HIT'
            );


            return {

                rows: cachedReactions,

                rowCount:
                    cachedReactions.length

            };

        }

    } catch (redisError) {

        console.error(
            'Redis GET failed:',
            redisError.message
        );

    }


    const result =
        await messageRepository.getMessageReactions(
            messageId
        );



    try {

        await redisRepository.setValue(
            cacheKey,
            result.rows,
            REACTION_CACHE_TTL
        );

    } catch (redisError) {

        console.error(
            'Redis SET failed:',
            redisError.message
        );

    }


    return result;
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


    const result =
        await messageRepository.markMessagesAsRead(
            messageIds,
            userId
        );


    try {

        await redisRepository.deleteValue(
            getUnreadCacheKey(
                conversationId,
                userId
            )
        );

    } catch (redisError) {

        console.error(
            'Redis cache invalidation failed:',
            redisError.message
        );

    }


    return result;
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


    const cacheKey =
        getUnreadCacheKey(
            conversationId,
            userId
        );




    try {

        const cachedCount =
            await redisRepository.getValue(
                cacheKey
            );


        if (
            cachedCount !== null &&
            cachedCount !== undefined
        ) {

            console.log(
                'Redis unread cache HIT'
            );


            return Number(
                cachedCount
            );

        }

    } catch (redisError) {

        console.error(
            'Redis GET failed:',
            redisError.message
        );

    }


    const count =
        await messageRepository.getUnreadCount(
            conversationId,
            userId
        );


    try {

        await redisRepository.setValue(
            cacheKey,
            count,
            UNREAD_CACHE_TTL
        );

    } catch (redisError) {

        console.error(
            'Redis SET failed:',
            redisError.message
        );

    }


    return count;
}


async function deleteConversationMessageCaches(
    conversationId
) {



    console.log(
        `Message cache invalidation requested for conversation ${conversationId}`
    );

}




module.exports = {

    sendMessage,

    getMessages,

    getMessageById,

    editMessage,

    deleteMessage,

    addReaction,

    removeReaction,

    getMessageReactions,

    markAsRead,

    searchMessages,

    getUnreadCount

};