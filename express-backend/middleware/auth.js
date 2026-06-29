import jwt from 'jsonwebtoken';

export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];
    if(!token){
        next({ status: 401, message: "Unauthorized"});
        return;
    }

    jwt.verify(token, process.env.TOKEN_SECRET, (err, user) => {
        if(err){
            next({ status: 403, message: "Forbidden"});
            return;
        }
        req.user = user;
        next();
    });
};