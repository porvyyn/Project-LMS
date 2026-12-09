"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
const firebase_1 = require("../lib/firebase");
async function requireAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).send('Unauthorized');
            return;
        }
        const token = authHeader.slice('Bearer '.length).trim();
        const decoded = await firebase_1.adminAuth.verifyIdToken(token);
        req.user = {
            uid: decoded.uid,
            email: decoded.email,
        };
        next();
    }
    catch (error) {
        console.error('[AUTH_MIDDLEWARE]', error);
        res.status(401).send('Unauthorized');
    }
}
//# sourceMappingURL=auth.js.map