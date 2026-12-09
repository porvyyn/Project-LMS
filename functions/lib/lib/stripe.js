"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStripe = getStripe;
const stripe_1 = __importDefault(require("stripe"));
let stripeInstance = null;
function getStripe() {
    if (!stripeInstance) {
        stripeInstance = new stripe_1.default(process.env.STRIPE_SECRET_KEY, {
            typescript: true,
            apiVersion: '2023-08-16',
        });
    }
    return stripeInstance;
}
//# sourceMappingURL=stripe.js.map