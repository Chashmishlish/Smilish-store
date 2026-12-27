import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectDB } from '@/lib/databaseConnection'
import { sendNewsletterWelcomeEmail } from '@/lib/newsletterEmail'
import NewsletterSubscriberModel from '@/models/NewsletterSubscriber.model'

const subscribeSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  consent: z.literal(true, { error: 'Please agree to receive newsletter emails.' }),
})

const hashToken = (token) => createHash('sha256').update(token).digest('hex')

export async function POST(request) {
  let subscriber
  let token

  try {
    let body
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ success: false, message: 'A valid JSON request is required.' }, { status: 400 })
    }

    const parsed = subscribeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid email and confirm your consent.',
      }, { status: 400 })
    }

    await connectDB()

    const now = new Date()
    token = randomBytes(32).toString('hex')
    const update = {
      email: parsed.data.email,
      status: 'subscribed',
      consentAt: now,
      subscribedAt: now,
      unsubscribedAt: null,
      unsubscribeTokenHash: hashToken(token),
    }

    subscriber = await NewsletterSubscriberModel.findOneAndUpdate(
      { email: parsed.data.email, status: 'unsubscribed' },
      { $set: update },
      { new: true, runValidators: true },
    )

    if (!subscriber) {
      const existing = await NewsletterSubscriberModel.findOne({ email: parsed.data.email }).select('_id status')
      if (existing) {
        return NextResponse.json({ success: false, message: 'This email is already subscribed.' }, { status: 409 })
      }

      subscriber = await NewsletterSubscriberModel.create(update)
    }
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.email) {
      return NextResponse.json({ success: false, message: 'This email is already subscribed.' }, { status: 409 })
    }
    console.error('Newsletter subscription could not be saved:', error)
    return NextResponse.json({ success: false, message: 'We could not save your subscription. Please try again later.' }, { status: 500 })
  }

  let emailResult
  try {
    emailResult = await sendNewsletterWelcomeEmail({
      email: subscriber.email,
      unsubscribeToken: token,
    })
  } catch (error) {
    console.error('Newsletter subscription was saved, but welcome email delivery failed:', error.message)
    return NextResponse.json({
      success: true,
      emailSent: false,
      message: 'Your subscription was saved, but the welcome email could not be delivered. Check the Resend configuration and try again.',
    }, { status: 201 })
  }

  if (!emailResult.sent) {
    const setup = emailResult.reason === 'invalid_site_url'
      ? 'Set SITE_URL to a valid site URL.'
      : `Configure ${emailResult.missing.join(', ')} in .env.local.`
    return NextResponse.json({
      success: true,
      emailSent: false,
      message: `Your subscription was saved, but welcome email delivery is not configured. ${setup}`,
    }, { status: 201 })
  }

  return NextResponse.json({
    success: true,
    emailSent: true,
    message: 'You are subscribed. A welcome email has been sent.',
  }, { status: 201 })
}
