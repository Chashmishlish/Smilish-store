
'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import Link from 'next/link'
import { Mail, ArrowRight, X } from 'lucide-react'

export default function NewsletterForm() {
  const [homepageSettings, setHomepageSettings] = useState(null)
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    let active = true
    axios.get('/api/homepage/settings')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Newsletter settings could not be loaded.')
        if (active) setHomepageSettings(data.data)
      })
      .catch((error) => console.error('Newsletter settings error:', error.message))
    return () => { active = false }
  }, [])

  // Handle newsletter subscription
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
        message:
          error.response?.data?.message ||
          'We could not subscribe you right now. Please try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  if (homepageSettings?.showNewsletter === false) return null

  return (
    <section className="mx-auto my-6 w-full max-w-7xl px-4 sm:my-8 sm:px-7 lg:px-10">
      <div className="rounded-2xl border border-[#f0e5e7] bg-[#fcf8f7] px-5 py-5 sm:px-8 sm:py-6">

        {/* Compact horizontal newsletter layout */}
        <div className="flex flex-col items-center justify-between gap-5 sm:flex-row sm:gap-8">

          {/* Left side: Newsletter text */}
          <div className="text-center sm:text-left">
            <h2 className="text-lg font-semibold tracking-tight text-[#292329] sm:text-xl">
              {homepageSettings?.newsletterHeadline || 'A little more lovely in your inbox.'}
            </h2>

            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              {homepageSettings?.newsletterDescription || 'Stay connected with all things lovely from Smilish.'}
            </p>
          </div>

          {/* Right side: Animated email icon or subscription form */}
          <div className="w-full sm:w-auto sm:min-w-[240px] sm:max-w-[390px]">

            {!showForm ? (
              <div className="flex justify-center sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  aria-label="Open newsletter subscription form"
                  className="group flex size-12 items-center justify-center rounded-full border border-[#f0dce1] bg-white text-[#a75e70] shadow-sm transition duration-300 hover:scale-110 hover:bg-[#a75e70] hover:text-white hover:shadow-md"
                >
                  <Mail
                    size={23}
                    strokeWidth={1.6}
                    className="animate-bounce"
                  />
                </button>
              </div>
            ) : (
              <div className="animate-[fadeIn_0.3s_ease-out]">

                {/* Email input and subscribe button */}
                <form onSubmit={handleSubmit}>
                  <div className="flex gap-2">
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
                      disabled={loading}
                      className="h-10 min-w-0 flex-1 rounded-lg border border-[#eadde0] bg-white px-3 text-xs outline-none focus:border-[#a75e70] focus:ring-2 focus:ring-[#a75e70]/10 disabled:opacity-60"
                    />

                    <button
                      type="submit"
                      disabled={loading || !consent}
                      className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-[#a75e70] px-3 text-xs font-medium text-white transition hover:bg-[#914b5d] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? 'Please wait...' : 'Subscribe'}
                      {!loading && <ArrowRight size={14} />}
                    </button>
                  </div>

                  {/* Consent checkbox */}
                  <label className="mt-2 flex cursor-pointer items-start gap-1.5 text-[10px] leading-4 text-gray-500">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                      disabled={loading}
                      required
                      className="mt-0.5 size-3 shrink-0 accent-[#a75e70]"
                    />

                    <span>
                      I agree to receive emails from Smilish.{' '}
                      <Link
                        href="/privacy-policy"
                        className="font-medium text-[#a75e70] underline"
                      >
                        Privacy Policy
                      </Link>
                    </span>
                  </label>
                </form>

                {/* Close form button */}
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="mt-2 flex items-center gap-1 text-[10px] text-gray-400 transition hover:text-[#a75e70]"
                >
                  <X size={12} />
                  Close
                </button>
              </div>
            )}

            {/* Subscription feedback */}
            {feedback && (
              <p
                role={feedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-2 rounded-lg px-2 py-1.5 text-[11px] ${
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
          </div>
        </div>
      </div>

      {/* Fade-in animation */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </section>
  )
}
