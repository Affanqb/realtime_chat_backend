const db = require('../config/db');
const bcrypt = require('bcrypt');

 
    async function createUser(name, email, password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const query = `
            INSERT INTO users (name, email, password)
            VALUES ($1, $2, $3)
            RETURNING id, name, email, created_at;
        `;

        const result = await db.query(query, [name, email, hashedPassword]);
        
        // Initialize presence
        await db.query(
            'INSERT INTO user_presence (user_id, status) VALUES ($1, $2)',
            [result.rows[0].id, 'offline']
        );
        
        return result.rows[0];
    }

    async function getUserByEmail(email) {
        const query = 'SELECT * FROM users WHERE email = $1';
        const result = await db.query(query, [email]);
        return result.rows[0];
    }

    async function getUserById(id) {
        const query = 'SELECT id, name, email, avatar_url, status, created_at FROM users WHERE id = $1';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }

    async function verifyPassword(hashedPassword, plainPassword) {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }


module.exports = {verifyPassword,getUserById,getUserByEmail,createUser};