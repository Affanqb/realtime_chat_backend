 const authService = require('../services/user.service');
const { successResponse , errorResponse} = require('../utils/response');
 
    async function signup(req, res, next) {
        try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                                            return errorResponse(res,400,'Name, email, and password are required')

                 
            }
            const { user, token } = await authService.signup(name, email, password);
const data = {user,token}

            return successResponse(res,201,"Signup Successfull",data)
            
        
        } catch (error) {
            next(error);
        }
    }

    async function login(req, res, next) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                            return errorResponse(res,400,'Email and password are required')

              
            }

            const { user, token } = await authService.login(email, password);

             
            const data = {user,token}
                        return successResponse(res,200,"Login Successfull",data)

        } catch (error) {
            if (error.message === 'Invalid credentials') {
             
            return errorResponse(res,401,'Invalid Credentials')
            }
            next(error);
        }
    }


        async function userById(req, res, next) {
        try {
     const id = req.user.id;

            

            const  user = await authService.getUserById(id);

             
             
                        return successResponse(res,200,"Data Fetched Successfully",user)

        } catch (error) {
            if (error.message === 'Invalid credentials') {
             
            return errorResponse(res,401,'Invalid Credentials')
            }
            next(error);
        }
    }

    async function verify(req, res) {
        // This will be called with auth middleware
        const user = await req.user;
                                return successResponse(res,200,"Token Valid",{ user })

     
    
}

module.exports = {signup, login,verify,userById};