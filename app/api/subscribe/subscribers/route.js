import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import NewsletterSubscriberModel from '@/models/NewsletterSubscriber.model'

const patchSchema = z.object({
  subscriberId: z.string().regex(/^[a-f\d]{24}$/i),
  status: z.literal('unsubscribed'),
})

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function GET(request) {
  const auth = await isAuthenticated('admin')
  if (!auth.isAuth) {
    return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
  }

  const params = request.nextUrl.searchParams
  const search = (params.get('search') || '').trim().slice(0, 100)
  const status = params.get('status') || 'all'
  const page = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.get('limit') || '10', 10) || 10))

  if (!['all', 'subscribed', 'unsubscribed'].includes(status)) {
    return NextResponse.json({ success: false, message: 'Invalid subscription status filter.' }, { status: 400 })
  }

  try {
    await connectDB()
    const filter = {}
    if (status !== 'all') filter.status = status
    if (search) filter.email = { $regex: escapeRegex(search), $options: 'i' }

    const [subscribers, total, subscribedCount, unsubscribedCount] = await Promise.all([
      NewsletterSubscriberModel.find(filter)
        .select('email status consentAt subscribedAt unsubscribedAt createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      NewsletterSubscriberModel.countDocuments(filter),
      NewsletterSubscriberModel.countDocuments({ status: 'subscribed' }),
      NewsletterSubscriberModel.countDocuments({ status: 'unsubscribed' }),
    ])

    return NextResponse.json({
      success: true,
      data: {
        subscribers,
        meta: { total, page, limit, subscribedCount, unsubscribedCount },
      },
    })
  } catch (error) {
    console.error('Newsletter subscriber list failed:', error)
    return NextResponse.json({ success: false, message: 'Could not load newsletter subscribers.' }, { status: 500 })
  }
}

export async function PATCH(request) {
  const auth = await isAuthenticated('admin')
  if (!auth.isAuth) {
    return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, message: 'A valid JSON request is required.' }, { status: 400 })
  }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: 'Invalid subscriber or subscription status.' }, { status: 400 })
  }

  try {
    await connectDB()
    const subscriber = await NewsletterSubscriberModel.findByIdAndUpdate(
      parsed.data.subscriberId,
      { $set: { status: 'unsubscribed', unsubscribedAt: new Date() } },
      { new: true, runValidators: true },
    ).select('email status consentAt subscribedAt unsubscribedAt createdAt')

    if (!subscriber) {
      return NextResponse.json({ success: false, message: 'Subscriber not found.' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: 'Subscriber unsubscribed.',
      data: subscriber,
    })
  } catch (error) {
    console.error('Newsletter subscriber status update failed:', error)
    return NextResponse.json({ success: false, message: 'Could not update subscriber status.' }, { status: 500 })
  }
}
