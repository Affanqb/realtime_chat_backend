const {Pool} = require('pg')
require('dotenv').config()


const pool = new Pool({
     host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password:process.env.DB_PASSWORD,
    database:process.env.DB_NAME,
})

pool.on('error',(err)=>{
    console.log(`Error while connecting to db ${err} `);
    
})

pool.on('connect',(success)=>{
    console.log(`DB Connected${success} `);
    
})

const query = async (text, params) => {
    const start = Date.now();
    try {
        const result = await pool.query(text, params);
        const duration = Date.now() - start;
        if (duration > 1000) {
            console.warn(`⚠️  Slow query (${duration}ms): ${text.substring(0, 50)}...`);
        }
        return result;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    }
};

/**
 * Execute transaction
 */
const transaction = async (callback) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    query,
    transaction,
    pool
};
 