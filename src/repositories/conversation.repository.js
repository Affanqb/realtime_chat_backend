const db = require('../config/db');


 
async function createDirectConversation(userId1, userId2) {

    try {
 
        return await db.transaction(async (client) => {


        
            const checkQuery = `
                SELECT DISTINCT c.id
                FROM conversations c

                JOIN conversation_members cm1
                    ON c.id = cm1.conversation_id

                JOIN conversation_members cm2
                    ON c.id = cm2.conversation_id

                WHERE c.type = 'DIRECT'

                AND cm1.user_id = $1
                AND cm2.user_id = $2

                LIMIT 1
            `;

            const existing = await client.query(
                checkQuery,
                [userId1, userId2]
            );


             if (existing.rows.length > 0) {

                return existing.rows[0].id;
            }


          

            const createQuery = `
                INSERT INTO conversations (type)
                VALUES ('DIRECT')
                RETURNING id
            `;

            const result = await client.query(createQuery);

            const conversationId = result.rows[0].id;


        

            const memberQuery = `
                INSERT INTO conversation_members (
                    conversation_id,
                    user_id
                )
                VALUES
                    ($1, $2),
                    ($1, $3)
            `;

            await client.query(
                memberQuery,
                [
                    conversationId,
                    userId1,
                    userId2
                ]
            );


     

            return conversationId;
        });

    } catch (error) {

        console.error(
            'Error creating direct conversation:',
            error
        );

        throw error;
    }
}


 
async function getUserConversations(
    userId,
    limit = 50,
    offset = 0
) {

    const query = `
        SELECT
            c.id,
            c.type,
            c.name,
            c.created_at,

            cm.muted,
            cm.archived,
            cm.pinned,

            (
                SELECT COUNT(*)
                FROM conversation_members
                WHERE conversation_id = c.id
            ) AS member_count,

            (
                SELECT COUNT(*)
                FROM messages
                WHERE conversation_id = c.id
                AND deleted_at IS NULL
            ) AS message_count

        FROM conversations c

        JOIN conversation_members cm
            ON c.id = cm.conversation_id

        WHERE cm.user_id = $1
        AND cm.archived = FALSE

        ORDER BY
            cm.pinned DESC,
            c.created_at DESC

        LIMIT $2
        OFFSET $3
    `;

    return await db.query(
        query,
        [userId, limit, offset]
    );
}



 
async function getConversationDetails(conversationId) {

    const query = `
        SELECT
            c.id,
            c.type,
            c.name,
            c.created_at,

            json_agg(
                json_build_object(
                    'id', u.id,
                    'name', u.name,
                    'email', u.email,
                    'avatar_url', u.avatar_url,
                    'status', u.status
                )
            ) AS members

        FROM conversations c

        LEFT JOIN conversation_members cm
            ON c.id = cm.conversation_id

        LEFT JOIN users u
            ON cm.user_id = u.id

        WHERE c.id = $1

        GROUP BY
            c.id,
            c.type,
            c.name,
            c.created_at
    `;

    const result = await db.query(
        query,
        [conversationId]
    );

    return result.rows[0];
}


 
async function archiveConversation(
    conversationId,
    userId
) {

    const query = `
        UPDATE conversation_members

        SET archived = TRUE

        WHERE conversation_id = $1
        AND user_id = $2
    `;

    return await db.query(
        query,
        [conversationId, userId]
    );
}



 
async function toggleMuteConversation(
    conversationId,
    userId
) {

    const query = `
        UPDATE conversation_members

        SET muted = NOT muted

        WHERE conversation_id = $1
        AND user_id = $2
    `;

    return await db.query(
        query,
        [conversationId, userId]
    );
}



 
async function togglePinConversation(
    conversationId,
    userId
) {

    const query = `
        UPDATE conversation_members

        SET pinned = NOT pinned

        WHERE conversation_id = $1
        AND user_id = $2
    `;

    return await db.query(
        query,
        [conversationId, userId]
    );
}



 
async function leaveConversation(
    conversationId,
    userId
) {

    const query = `
        DELETE FROM conversation_members

        WHERE conversation_id = $1
        AND user_id = $2
    `;

    return await db.query(
        query,
        [conversationId, userId]
    );
}



 

module.exports = {
    createDirectConversation,
    getUserConversations,
    getConversationDetails,
    archiveConversation,
    toggleMuteConversation,
    togglePinConversation,
    leaveConversation
};