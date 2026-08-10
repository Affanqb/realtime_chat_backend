 const authService = require('../services/user.service');
const { successResponse, errorResponse } = require('../utils/response');

function authMiddleware (req, res, next)   {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            
            return errorResponse(res,401,'No Token Provided')
        }

        const token = authHeader.substring(7);
        const decoded = authService.verifyToken(token);

        if (!decoded) {
           
                        return errorResponse(res,401,'Invalid Token')

        }

        req.user = decoded;
        console.log(decoded);
        
        next();
    } catch (error) {
   
                                return errorResponse(res,401,'Authentication Failed')

    }
};

module.exports = authMiddleware;