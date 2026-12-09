import Stripe from 'stripe'
import { Router, type Request, type Response } from 'express'

import { adminDb, COLLECTIONS, FieldValue } from '../lib/firebase'
import { getStripe } from '../lib/stripe'

export const webhookRouter = Router()

interface RawBodyRequest extends Request {
  rawBody?: Buffer
}

webhookRouter.post('/', async (req: RawBodyRequest, res: Response) => {
  const signature = req.headers['stripe-signature'] as string
  const rawBody = req.rawBody ?? req.body

  let event: Stripe.Event

  try {
    const stripe = getStripe()
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    )
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    res.status(400).send(`Webhook Error: ${message}`)
    return
  }

  const session = event.data.object as Stripe.Checkout.Session
  const userId = session?.metadata?.userId
  const courseId = session?.metadata?.courseId

  if (event.type === 'checkout.session.completed') {
    if (!userId || !courseId) {
      res.status(400).send('Webhook Error: Missing metadata')
      return
    }

    const purchaseId = `${userId}_${courseId}`
    await adminDb.collection(COLLECTIONS.PURCHASES).doc(purchaseId).set(
      {
        userId,
        courseId,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
  } else {
    res.status(200).send(`Webhook Error: Unhandled event type ${event.type}`)
    return
  }

  res.status(200).send(null)
})
