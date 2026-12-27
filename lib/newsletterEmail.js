const RESEND_EMAILS_URL = 'https://api.resend.com/emails'

export async function sendNewsletterEmail({ to, subject, html, text, headers = {} }) {
  const missing = ['RESEND_API_KEY', 'RESEND_FROM_EMAIL']
    .filter((name) => !process.env[name])

  if (missing.length) {
    return { sent: false, reason: 'not_configured', missing }
  }

  const result = await fetch(RESEND_EMAILS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL,
      to: [to],
      subject,
      html,
      text,
      headers,
    }),
  })

  if (!result.ok) {
    throw new Error(`Resend rejected the email request with status ${result.status}.`)
  }

  return { sent: true }
}

export async function sendNewsletterWelcomeEmail({ email, unsubscribeToken }) {
  const missing = ['RESEND_API_KEY', 'RESEND_FROM_EMAIL', 'SITE_URL']
    .filter((name) => !process.env[name])
  if (missing.length) {
    return { sent: false, reason: 'not_configured', missing }
  }

  let siteUrl
  try {
    siteUrl = new URL(process.env.SITE_URL)
    if (!['http:', 'https:'].includes(siteUrl.protocol)) throw new Error('Unsupported site URL protocol.')
  } catch {
    return { sent: false, reason: 'invalid_site_url', missing: ['SITE_URL'] }
  }

  const unsubscribePageUrl = new URL('/newsletter/unsubscribe', siteUrl)
  unsubscribePageUrl.searchParams.set('token', unsubscribeToken)

  const oneClickUnsubscribeUrl = new URL('/api/subscribe/unsubscribe', siteUrl)
  oneClickUnsubscribeUrl.searchParams.set('token', unsubscribeToken)

  return sendNewsletterEmail({
    to: email,
    subject: 'Welcome to the Smilish newsletter',
    text: `Thanks for subscribing to Smilish updates. You can unsubscribe any time here: ${unsubscribePageUrl}`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#292524"><h1 style="color:#bd526d">Welcome to Smilish</h1><p>Thanks for subscribing. We'll send you occasional news and offers.</p><p><a href="${unsubscribePageUrl}" style="color:#bd526d">Unsubscribe from the newsletter</a></p></div>`,
    headers: {
      'List-Unsubscribe': `<${oneClickUnsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  })
}
