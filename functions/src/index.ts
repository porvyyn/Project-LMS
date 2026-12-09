import cors from 'cors'
import express from 'express'
import { onRequest } from 'firebase-functions/v2/https'

import { coursesRouter } from './routes/courses'
import { webhookRouter } from './routes/webhook'

const app = express()

app.use(cors({ origin: true }))

// Stripe webhook needs raw body (Firebase Functions provides req.rawBody automatically)
app.use('/webhook', webhookRouter)

app.use(express.json())
app.use('/courses', coursesRouter)

export const api = onRequest({ cors: true }, app)
