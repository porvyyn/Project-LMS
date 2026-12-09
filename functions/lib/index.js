"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const https_1 = require("firebase-functions/v2/https");
const courses_1 = require("./routes/courses");
const webhook_1 = require("./routes/webhook");
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: true }));
// Stripe webhook needs raw body (Firebase Functions provides req.rawBody automatically)
app.use('/webhook', webhook_1.webhookRouter);
app.use(express_1.default.json());
app.use('/courses', courses_1.coursesRouter);
exports.api = (0, https_1.onRequest)({ cors: true }, app);
//# sourceMappingURL=index.js.map