import { NextResponse } from 'next/server'
import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import NewsletterSubscriberModel from '@/models/NewsletterSubscriber.model'

const csvCell = (value) => {
  let text = value instanceof Date ? value.toISOString() : String(value ?? '')
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export async function GET(request) {
  const auth = await isAuthenticated('admin')
  if (!auth.isAuth) {
    return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
  }

  const status = request.nextUrl.searchParams.get('status') || 'all'
  if (!['all', 'subscribed', 'unsubscribed'].includes(status)) {
    return NextResponse.json({ success: false, message: 'Invalid subscription status filter.' }, { status: 400 })
  }

  try {
    await connectDB()
    const filter = status === 'all' ? {} : { status }
    const subscribers = await NewsletterSubscriberModel.find(filter)
      .select('email status consentAt subscribedAt unsubscribedAt')
      .sort({ createdAt: -1 })
      .lean()

    const csvRows = [
      ['Email', 'Status', 'Consent At', 'Subscribed At', 'Unsubscribed At'],
      ...subscribers.map((subscriber) => [
        subscriber.email,
        subscriber.status,
        subscriber.consentAt,
        subscriber.subscribedAt,
        subscriber.unsubscribedAt,
      ]),
    ]
    const csv = csvRows.map((row) => row.map(csvCell).join(',')).join('\r\n')
    const filename = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`

    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('Newsletter subscriber export failed:', error)
    return NextResponse.json({ success: false, message: 'Could not export newsletter subscribers.' }, { status: 500 })
  }
}
