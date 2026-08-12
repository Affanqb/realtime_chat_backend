const db = require('../config/db');
const bcrypt = require('bcrypt');

 async function createUser(name, email, hashedPassword) {

    return await db.transaction(async (client) => {

        // Create user
        const userResult = await client.query(
            `
            INSERT INTO users (
                name,
                email,
                password
            )
            VALUES ($1, $2, $3)
            RETURNING id, name, email, created_at
            `,
            [name, email, hashedPassword]
        );

        const user = userResult.rows[0];


        // Initialize user presence both as a transcation so it will be roll back if any issue occurs to follow acid property 
        await client.query(
            `
            INSERT INTO user_presence (
                user_id,
                status
            )
            VALUES ($1, $2)
            `,
            [user.id, 'offline']
        );


 
        return user;
    });
}


async function getUserByEmail(email) {

    const query = `
        SELECT *
        FROM users
        WHERE email = $1
    `;

    const result = await db.query(query, [email]);

    return result.rows[0];
}


async function getUserById(id) {

    const query = `
        SELECT
            id,
            name,
            email,
            avatar_url,
            status,
            created_at
        FROM users
        WHERE id = $1
    `;

    const result = await db.query(query, [id]);

    return result.rows[0];
}


async function verifyPassword(hashedPassword, plainPassword) {

    return bcrypt.compare(
        plainPassword,
        hashedPassword
    );
}


module.exports = {verifyPassword,getUserById,getUserByEmail,createUser};