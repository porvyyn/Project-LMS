"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookRouter = void 0;
const express_1 = require("express");
const firebase_1 = require("../lib/firebase");
const stripe_1 = require("../lib/stripe");
exports.webhookRouter = (0, express_1.Router)();
exports.webhookRouter.post('/', async (req, res) => {
    const signature = req.headers['stripe-signature'];
    const rawBody = req.rawBody ?? req.body;
    let event;
    try {
        const stripe = (0, stripe_1.getStripe)();
        event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        res.status(400).send(`Webhook Error: ${message}`);
        return;
    }
    const session = event.data.object;
    const userId = session?.metadata?.userId;
    const courseId = session?.metadata?.courseId;
    if (event.type === 'checkout.session.completed') {
        if (!userId || !courseId) {
            res.status(400).send('Webhook Error: Missing metadata');
            return;
        }
        const purchaseId = `${userId}_${courseId}`;
        await firebase_1.adminDb.collection(firebase_1.COLLECTIONS.PURCHASES).doc(purchaseId).set({
            userId,
            courseId,
            createdAt: firebase_1.FieldValue.serverTimestamp(),
            updatedAt: firebase_1.FieldValue.serverTimestamp(),
        }, { merge: true });
    }
    else {
        res.status(200).send(`Webhook Error: Unhandled event type ${event.type}`);
        return;
    }
    res.status(200).send(null);
});
//# sourceMappingURL=webhook.js.map