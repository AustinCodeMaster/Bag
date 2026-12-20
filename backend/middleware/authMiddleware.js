const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
    const authHeader = req.get("Authorization");
    
    //This extracts the JWT from the Bearer <token> header and rejects requesrts without a token
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. No token provided."
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

module.exports = authenticateToken;