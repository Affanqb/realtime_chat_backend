const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');

 
    async function signup(name, email, password) {
        // Check if user exists
        const existingUser = await userRepository.getUserByEmail(email);
        if (existingUser) {
            throw new Error('User already exists');
        }

        // Validate input
        if (!name || !email || !password) {
            throw new Error('Name, email, and password are required');
        }

        if (password.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }

        // Create user
        const user = await userRepository.createUser(name, email, password);
        
        // Generate token
        const token = await generateToken(user.id, user.email, user.name);
        
        return {
            user,
            token
        };
    }

    async function login(email, password) {
        // Find user
        const user = await userRepository.getUserByEmail(email);
        if (!user) {
            throw new Error('Invalid credentials');
        }

        // Verify password
        const isValid = await userRepository.verifyPassword(user.password, password);
        if (!isValid) {
            throw new Error('Invalid credentials');
        }

        // Generate token
        const token = await generateToken(user.id, user.email, user.name);
        
        return {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                status: user.status
            },
            token
        };
    }

   async function generateToken(userId, email, name) {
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

   async function   verifyToken(token) {
        try {
            return jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-key');
        } catch (error) {
            return null;
        }

}

module.exports = {verifyToken, generateToken,login,signup};