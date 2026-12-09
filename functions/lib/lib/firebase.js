"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLLECTIONS = exports.FieldValue = exports.adminDb = exports.adminAuth = void 0;
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
Object.defineProperty(exports, "FieldValue", { enumerable: true, get: function () { return firestore_1.FieldValue; } });
if ((0, app_1.getApps)().length === 0) {
    (0, app_1.initializeApp)();
}
exports.adminAuth = (0, auth_1.getAuth)();
exports.adminDb = (0, firestore_1.getFirestore)();
exports.COLLECTIONS = {
    CATEGORIES: 'categories',
    COURSES: 'courses',
    ATTACHMENTS: 'attachments',
    CHAPTERS: 'chapters',
    MUX_DATA: 'muxData',
    USER_PROGRESS: 'userProgress',
    PURCHASES: 'purchases',
    STRIPE_CUSTOMERS: 'stripeCustomers',
};
//# sourceMappingURL=firebase.js.map