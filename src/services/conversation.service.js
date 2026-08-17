const conversationRepository =
    require('../repositories/conversation.repository');

const redisRepository =
    require('../repositories/redis.repository');



function conversationDetailsKey(conversationId) {
    return `conversation:${conversationId}`;
}


function userConversationsKey(
    userId,
    limit,
    offset
) {
    return `user:${userId}:conversations:${limit}:${offset}`;
}



async function invalidateConversationCache(
    conversationId
) {
    const key =
        conversationDetailsKey(conversationId);

    await redisRepository.deleteValue(key);
}


async function invalidateUserConversationCache(
    userId
) {


    await redisRepository.deleteValue(
        userConversationsKey(userId, 50, 0)
    );
}



async function getOrCreateDirectConversation(
    currentUserId,
    targetUserId
) {

    if (currentUserId === targetUserId) {
        throw new Error(
            'Cannot create conversation with yourself'
        );
    }


    const conversationId =
        await conversationRepository.createDirectConversation(
            currentUserId,
            targetUserId
        );



    await Promise.all([
        invalidateUserConversationCache(
            currentUserId
        ),

        invalidateUserConversationCache(
            targetUserId
        )
    ]);



    return await getConversationDetailsCached(
        conversationId
    );
}




async function getUserConversations(
    userId,
    limit = 50,
    offset = 0
) {

    const cacheKey =
        userConversationsKey(
            userId,
            limit,
            offset
        );




    const cached =
        await redisRepository.getValue(
            cacheKey
        );


    if (cached) {

        console.log(
            `Redis HIT: ${cacheKey}`
        );

        return JSON.parse(cached);
    }


    console.log(
        `Redis MISS: ${cacheKey}`
    );



    const result =
        await conversationRepository.getUserConversations(
            userId,
            limit,
            offset
        );


    const response = {
        conversations: result.rows,
        total: result.rowCount,
        limit,
        offset
    };



    await redisRepository.setValue(
        cacheKey,
        JSON.stringify(response),
        60
    );


    return response;
}




async function getConversationDetailsCached(
    conversationId
) {

    const cacheKey =
        conversationDetailsKey(
            conversationId
        );




    const cached =
        await redisRepository.getValue(
            cacheKey
        );


    if (cached) {

        console.log(
            `Redis HIT: ${cacheKey}`
        );

        return JSON.parse(cached);
    }


    console.log(
        `Redis MISS: ${cacheKey}`
    );



    const conversation =
        await conversationRepository.getConversationDetails(
            conversationId
        );


    if (!conversation) {
        return null;
    }



    await redisRepository.setValue(
        cacheKey,
        JSON.stringify(conversation),
        300
    );


    return conversation;
}




async function getConversation(
    conversationId,
    userId
) {

    const conversation =
        await getConversationDetailsCached(
            conversationId
        );


    if (!conversation) {
        throw new Error(
            'Conversation not found'
        );
    }


    const isMember =
        conversation.members?.some(
            member => member.id === userId
        );


    if (!isMember) {
        throw new Error(
            'Not authorized to access this conversation'
        );
    }


    return conversation;
}




async function archiveConversation(
    conversationId,
    userId
) {

    const conversation =
        await getConversationDetailsCached(
            conversationId
        );


    if (!conversation) {
        throw new Error(
            'Conversation not found'
        );
    }


    const isMember =
        conversation.members?.some(
            member => member.id === userId
        );


    if (!isMember) {
        throw new Error(
            'Not authorized'
        );
    }


    await conversationRepository.archiveConversation(
        conversationId,
        userId
    );


    await Promise.all([
        invalidateConversationCache(
            conversationId
        ),

        invalidateUserConversationCache(
            userId
        )
    ]);
}



async function toggleMuteConversation(
    conversationId,
    userId
) {

    const conversation =
        await getConversationDetailsCached(
            conversationId
        );


    if (!conversation) {
        throw new Error(
            'Conversation not found'
        );
    }


    const isMember =
        conversation.members?.some(
            member => member.id === userId
        );


    if (!isMember) {
        throw new Error(
            'Not authorized'
        );
    }


    await conversationRepository.toggleMuteConversation(
        conversationId,
        userId
    );


    await Promise.all([
        invalidateConversationCache(
            conversationId
        ),

        invalidateUserConversationCache(
            userId
        )
    ]);
}



async function togglePinConversation(
    conversationId,
    userId
) {

    const conversation =
        await getConversationDetailsCached(
            conversationId
        );


    if (!conversation) {
        throw new Error(
            'Conversation not found'
        );
    }


    const isMember =
        conversation.members?.some(
            member => member.id === userId
        );


    if (!isMember) {
        throw new Error(
            'Not authorized'
        );
    }


    await conversationRepository.togglePinConversation(
        conversationId,
        userId
    );


    await Promise.all([
        invalidateConversationCache(
            conversationId
        ),

        invalidateUserConversationCache(
            userId
        )
    ]);
}




async function leaveConversation(
    conversationId,
    userId
) {

    const conversation =
        await getConversationDetailsCached(
            conversationId
        );


    if (!conversation) {
        throw new Error(
            'Conversation not found'
        );
    }


    if (conversation.type !== 'GROUP') {
        throw new Error(
            'Can only leave group conversations'
        );
    }


    const isMember =
        conversation.members?.some(
            member => member.id === userId
        );


    if (!isMember) {
        throw new Error(
            'Not authorized'
        );
    }


    await conversationRepository.leaveConversation(
        conversationId,
        userId
    );


    await Promise.all([
        invalidateConversationCache(
            conversationId
        ),

        invalidateUserConversationCache(
            userId
        )
    ]);
}


module.exports = {
    leaveConversation,
    toggleMuteConversation,
    togglePinConversation,
    archiveConversation,
    getConversation,
    getUserConversations,
    getOrCreateDirectConversation
};