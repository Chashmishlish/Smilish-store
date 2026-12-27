'use client'

import { useState } from 'react'
import axios from 'axios'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'

export default function NewsletterUnsubscribe({ token }) {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [completed, setCompleted] = useState(false)

  const unsubscribe = async () => {
    setLoading(true)
    setMessage('')

    try {
      const { data } = await axios.post('/api/subscribe/unsubscribe', { token })
      setMessage(data.message)
      setCompleted(data.success)
    } catch (error) {
      setMessage(error.response?.data?.message || 'We could not process your request. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto my-12 w-full max-w-xl px-4 sm:my-16">
      <div className="rounded-3xl border border-pink-100 bg-gradient-to-br from-rose-50 to-white p-6 text-center shadow-sm sm:p-10">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-white text-[#bd526d] shadow-sm">
          <MailCheck size={23} />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          {completed ? 'You are unsubscribed' : 'Newsletter preferences'}
        </h1>
        <p
          role={message ? (completed ? 'status' : 'alert') : undefined}
          className={`mt-3 text-sm leading-6 ${completed ? 'text-green-700' : 'text-gray-600'}`}
        >
          {message || (token
            ? 'Confirm below if you no longer want to receive Smilish newsletter emails.'
            : 'This unsubscribe link is missing its token. Use the link from your Smilish email or contact support.')}
        </p>
        {!completed && token && (
          <button
            type="button"
            onClick={unsubscribe}
            disabled={loading}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#bd526d] px-5 text-sm font-semibold text-white transition hover:bg-[#a7435d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Processing…' : 'Confirm unsubscribe'}
          </button>
        )}
        <Link href="/" className="mt-6 block text-sm font-medium text-[#a7435d] underline underline-offset-4">
          Return to Smilish
        </Link>
      </div>
    </section>
  )
}
