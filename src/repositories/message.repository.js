const db = require('../config/db');

 
async function createMessage(conversationId, senderId, content) {
    const query = `
        INSERT INTO messages (
            conversation_id,
            sender_id,
            content
        )
        VALUES ($1, $2, $3)
        RETURNING
            id,
            conversation_id,
            sender_id,
            content,
            created_at,
            updated_at
    `;

    const result = await db.query(
        query,
        [conversationId, senderId, content]
    );

    return result.rows[0];
}

 
async function getConversationMessages(
    conversationId,
    limit = 50,
    offset = 0
) {
    const query = `
        SELECT
            m.id,
            m.conversation_id,
            m.sender_id,
            m.content,
            m.created_at,
            m.updated_at,
            m.deleted_at,

            u.name AS sender_name,
            u.avatar_url AS sender_avatar,

            (
                SELECT COUNT(*)
                FROM message_reactions
                WHERE message_id = m.id
            ) AS reaction_count,

            (
                SELECT COUNT(*)
                FROM message_read_receipts
                WHERE message_id = m.id
            ) AS read_count

        FROM messages m

        LEFT JOIN users u
            ON m.sender_id = u.id

        WHERE m.conversation_id = $1
        AND m.deleted_at IS NULL

        ORDER BY m.created_at DESC

        LIMIT $2
        OFFSET $3
    `;

    return await db.query(
        query,
        [conversationId, limit, offset]
    );
}


 
async function getMessageById(messageId) {
    const query = `
        SELECT
            m.id,
            m.conversation_id,
            m.sender_id,
            m.content,
            m.created_at,
            m.updated_at,
            m.edited_at,
            m.deleted_at,

            u.name AS sender_name,
            u.avatar_url AS sender_avatar

        FROM messages m

        LEFT JOIN users u
            ON m.sender_id = u.id

        WHERE m.id = $1
        AND m.deleted_at IS NULL
    `;

    const result = await db.query(
        query,
        [messageId]
    );

    return result.rows[0];
}


 
async function updateMessage(messageId, content) {
    const query = `
        UPDATE messages

        SET
            content = $1,
            edited_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE id = $2
        AND deleted_at IS NULL

        RETURNING
            id,
            conversation_id,
            sender_id,
            content,
            created_at,
            updated_at,
            edited_at
    `;

    const result = await db.query(
        query,
        [content, messageId]
    );

    return result.rows[0];
}


 
async function deleteMessage(messageId) {
    const query = `
        UPDATE messages

        SET
            deleted_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE id = $1
        AND deleted_at IS NULL

        RETURNING
            id,
            conversation_id,
            sender_id,
            deleted_at
    `;

    const result = await db.query(
        query,
        [messageId]
    );

    return result.rows[0];
}


 
async function addReaction(messageId, userId, emoji) {
    const query = `
        INSERT INTO message_reactions (
            message_id,
            user_id,
            emoji
        )
        VALUES ($1, $2, $3)

        ON CONFLICT (
            message_id,
            user_id,
            emoji
        )
        DO NOTHING

        RETURNING *
    `;

    const result = await db.query(
        query,
        [messageId, userId, emoji]
    );

    return result.rows[0];
}


 
async function removeReaction(
    messageId,
    userId,
    emoji
) {
    const query = `
        DELETE FROM message_reactions

        WHERE message_id = $1
        AND user_id = $2
        AND emoji = $3

        RETURNING *
    `;

    const result = await db.query(
        query,
        [messageId, userId, emoji]
    );

    return result.rows[0];
}


 
async function getMessageReactions(messageId) {
    const query = `
        SELECT
            emoji,
            COUNT(*) AS count,
            ARRAY_AGG(DISTINCT user_id) AS user_ids

        FROM message_reactions

        WHERE message_id = $1

        GROUP BY emoji
    `;

    return await db.query(
        query,
        [messageId]
    );
}


 
async function markMessagesAsRead(
    messageIds,
    userId
) {
    if (!messageIds || messageIds.length === 0) {
        return {
            rowCount: 0
        };
    }

    const placeholders = messageIds
        .map(
            (_, index) =>
                `($${index + 1}, $${messageIds.length + 1})`
        )
        .join(',');

    const query = `
        INSERT INTO message_read_receipts (
            message_id,
            user_id
        )

        VALUES ${placeholders}

        ON CONFLICT (
            message_id,
            user_id
        )
        DO NOTHING
    `;

    return await db.query(
        query,
        [...messageIds, userId]
    );
}


 
async function getUnreadCount(
    conversationId,
    userId
) {
    const query = `
        SELECT COUNT(*) AS unread_count

        FROM messages m

        WHERE m.conversation_id = $1

        AND m.deleted_at IS NULL

        AND m.sender_id != $2

        AND NOT EXISTS (
            SELECT 1
            FROM message_read_receipts
            WHERE message_id = m.id
            AND user_id = $2
        )
    `;

    const result = await db.query(
        query,
        [conversationId, userId]
    );

    return parseInt(
        result.rows[0].unread_count,
        10
    ) || 0;
}


 
async function searchMessages(
    conversationId,
    searchTerm,
    limit = 20
) {
    const query = `
        SELECT
            m.id,
            m.content,
            m.sender_id,
            m.created_at,

            u.name AS sender_name

        FROM messages m

        LEFT JOIN users u
            ON m.sender_id = u.id

        WHERE m.conversation_id = $1

        AND m.deleted_at IS NULL

        AND m.content ILIKE $2

        ORDER BY m.created_at DESC

        LIMIT $3
    `;

    return await db.query(
        query,
        [
            conversationId,
            `%${searchTerm}%`,
            limit
        ]
    );
}


module.exports = {
    createMessage,
    getConversationMessages,
    getMessageById,
    updateMessage,
    deleteMessage,
    addReaction,
    removeReaction,
    getMessageReactions,
    markMessagesAsRead,
    getUnreadCount,
    searchMessages
};