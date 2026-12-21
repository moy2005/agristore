import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config/env.js';
import { logger } from '../libs/logger.js';

export const authRequired = (req, res, next) => {
    try {

        
        const authHeader = req.headers.authorization;


        if (!authHeader) {
            return res.status(401).json({
                message: "No token provided",
                code: "NO_TOKEN"
            });
        }

        if (!authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Invalid token format",
                code: "INVALID_TOKEN_FORMAT"
            });
        }

        const token = authHeader.split(" ")[1];

        jwt.verify(token, TOKEN_SECRET, (err, decoded) => {
            if (err) {
                if (err.name === 'TokenExpiredError') {
                    return res.status(401).json({
                        message: "Token expired",
                        code: "TOKEN_EXPIRED"
                    });
                }
                return res.status(401).json({
                    message: "Invalid token",
                    code: "INVALID_TOKEN"
                });
            }
            req.user = decoded;
            next();
        });
    } catch (error) {
        logger.error({ err: error }, "Error en middleware");
        return res.status(500).json({
            message: "Server error while validating token",
            code: "SERVER_ERROR"
        });
    }
};

