'use client'

import { useState } from 'react'
import axios from 'axios'
import Link from 'next/link'
import { ArrowRight, Mail, Sparkles } from 'lucide-react'

export default function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setFeedback(null)

    try {
      const { data } = await axios.post('/api/subscribe', {
        email: email.trim(),
        consent,
      })

      setFeedback({
        type: data.emailSent ? 'success' : 'warning',
        message: data.message,
      })
      if (data.success) {
        setEmail('')
        setConsent(false)
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.response?.data?.message || 'We could not subscribe you right now. Please try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <section aria-labelledby="newsletter-title" className="mx-auto my-10 w-full max-w-7xl px-4 sm:my-14 sm:px-7 lg:px-10">
      <div className="relative overflow-hidden rounded-3xl border border-pink-100 bg-gradient-to-br from-rose-50 via-pink-50 to-white px-5 py-9 shadow-sm sm:px-10 sm:py-12 lg:px-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full bg-pink-100/70 blur-2xl sm:size-64" />
        <div className="relative mx-auto max-w-2xl text-center">
          <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-white text-[#bd526d] shadow-sm">
            <Sparkles size={22} />
          </span>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#bd526d]">Smilish updates</p>
          <h2 id="newsletter-title" className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            A little more lovely in your inbox.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
            Get new arrivals, thoughtful style notes, and occasional offers. Unsubscribe whenever you like.
          </p>

          <form onSubmit={handleSubmit} className="mx-auto mt-6 max-w-xl text-left">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-pink-200 bg-white px-3 shadow-sm focus-within:ring-2 focus-within:ring-pink-300">
                <Mail size={18} aria-hidden="true" className="shrink-0 text-gray-400" />
                <input
                  id="newsletter-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Your email address"
                  className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
                  disabled={loading}
                />
              </div>
              <button
                type="submit"
                disabled={loading || !consent}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#bd526d] px-5 text-sm font-semibold text-white transition hover:bg-[#a7435d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Subscribing…' : 'Subscribe'}
                {!loading && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-2 text-left text-xs leading-5 text-gray-600">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                disabled={loading}
                className="mt-1 size-4 shrink-0 accent-[#bd526d]"
                required
              />
              <span>
                I agree to receive newsletter emails from Smilish. I can unsubscribe at any time. See our{' '}
                <Link href="/privacy-policy" className="font-medium text-[#a7435d] underline underline-offset-2">
                  Privacy Policy
                </Link>.
              </span>
            </label>

            {feedback && (
              <p
                role={feedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                  feedback.type === 'success'
                    ? 'bg-green-50 text-green-800'
                    : feedback.type === 'warning'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-red-50 text-red-700'
                }`}
              >
                {feedback.message}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  )
}
