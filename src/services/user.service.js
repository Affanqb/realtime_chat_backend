const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const redisRepository = require('../repositories/redis.repository')
const userRepository = require('../repositories/user.repository');
const USER_CACHE_TTL = 300;  


function userCacheKey(userId) {
    return `user:${userId}`;
}


async function signup(name, email, password) {

 
    if (!name || !email || !password) {
        throw new Error(
            'Name, email, and password are required'
        );
    }

    if (password.length < 6) {
        throw new Error(
            'Password must be at least 6 characters'
        );
    }


     const existingUser =
        await userRepository.getUserByEmail(email);

    if (existingUser) {
        throw new Error('User already exists');
    }


     const hashedPassword =
        await bcrypt.hash(password, 10);

 
    const user =
        await userRepository.createUser(
            name,
            email,
            hashedPassword
        );


     const token = generateToken(
        user.id,
        user.email,
        user.name
    );


    return {
        user,
        token
    };
}

async function getUserById(userId) {

    const cacheKey =
        userCacheKey(userId);


  

    const cachedUser =
        await redisRepository.getValue(cacheKey);


    if (cachedUser) {

        console.log('🟢 Redis CACHE HIT');

        return cachedUser;
    }


    console.log('🔴 Redis CACHE MISS');


 

    const user =
        await userRepository.getUserById(userId);


    if (!user) {
        throw new Error('User not found');
    }


 

    await redisRepository.setValue(
        cacheKey,
        user,
        USER_CACHE_TTL
    );


 

    return user;
}
async function login(email, password) {

    if (!email || !password) {
        throw new Error(
            'Email and password are required'
        );
    }


    const user =
        await userRepository.getUserByEmail(email);

    if (!user) {
        throw new Error('Invalid credentials');
    }


    const isValid =
        await userRepository.verifyPassword(
            user.password,
            password
        );

    if (!isValid) {
        throw new Error('Invalid credentials');
    }


    const token = generateToken(
        user.id,
        user.email,
        user.name
    );


    const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status
    };


    return {
        user: safeUser,
        token
    };
}


function generateToken(userId, email, name) {

    return jwt.sign(
        {
            id: userId,
            email,
            name
        },
        process.env.JWT_SECRET || 'dev-secret-key',
        {
            expiresIn: process.env.JWT_EXPIRY || '7d'
        }
    );
}


function verifyToken(token) {

    try {

        return jwt.verify(
            token,
            process.env.JWT_SECRET || 'dev-secret-key'
        );

    } catch (error) {

        return null;
    }
}


module.exports = {
    signup,
    login,
    generateToken,
    getUserById,
    verifyToken
};