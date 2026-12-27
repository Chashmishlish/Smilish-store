import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectDB } from '@/lib/databaseConnection'
import NewsletterSubscriberModel from '@/models/NewsletterSubscriber.model'

const tokenSchema = z.string().regex(/^[a-f\d]{64}$/i)
const hashToken = (token) => createHash('sha256').update(token).digest('hex')

export async function POST(request) {
  let token = request.nextUrl.searchParams.get('token') || ''

  try {
    const contentType = request.headers.get('content-type') || ''
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.formData()
      if (formData.get('List-Unsubscribe') !== 'One-Click') {
        return NextResponse.json({ success: false, message: 'Invalid unsubscribe request.' }, { status: 400 })
      }
    } else {
      let body
      try {
        body = await request.json()
      } catch {
        return NextResponse.json({ success: false, message: 'A valid unsubscribe token is required.' }, { status: 400 })
      }
      if (body && typeof body.token === 'string') token = body.token
    }

    const parsedToken = tokenSchema.safeParse(token)
    if (!parsedToken.success) {
      return NextResponse.json({ success: false, message: 'This unsubscribe link is invalid or expired.' }, { status: 400 })
    }

    await connectDB()
    const tokenHash = hashToken(parsedToken.data)
    const subscriber = await NewsletterSubscriberModel.findOneAndUpdate(
      { unsubscribeTokenHash: tokenHash, status: 'subscribed' },
      { $set: { status: 'unsubscribed', unsubscribedAt: new Date() } },
      { new: true },
    )

    if (subscriber) {
      return NextResponse.json({ success: true, message: 'You have been unsubscribed from the Smilish newsletter.' })
    }

    const existing = await NewsletterSubscriberModel.exists({ unsubscribeTokenHash: tokenHash })
    if (existing) {
      return NextResponse.json({ success: true, message: 'This email is already unsubscribed.' })
    }

    return NextResponse.json({ success: false, message: 'This unsubscribe link is invalid or expired.' }, { status: 404 })
  } catch (error) {
    console.error('Newsletter unsubscribe failed:', error)
    return NextResponse.json({ success: false, message: 'We could not process your request. Please try again later.' }, { status: 500 })
  }
}
