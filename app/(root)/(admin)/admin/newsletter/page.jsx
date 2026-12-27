'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import { Download, Search } from 'lucide-react'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { showToast } from '@/lib/showToast'
import { ADMIN_DASHBOARD, ADMIN_NEWSLETTER_SHOW } from '@/routes/AdminPanelRoutes'

const breadcrumbData = [
  { href: ADMIN_DASHBOARD, label: 'Home' },
  { href: ADMIN_NEWSLETTER_SHOW, label: 'Newsletter Subscribers' },
]

const formatDate = (date) => date ? new Date(date).toLocaleString() : '—'

export default function NewsletterSubscribersPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [subscribers, setSubscribers] = useState([])
  const [meta, setMeta] = useState({ total: 0, limit: 10, subscribedCount: 0, unsubscribedCount: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    axios.get('/api/subscribe/subscribers', {
      params: { search: debouncedSearch, status, page, limit: 10 },
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Could not load subscribers.')
        setSubscribers(data.data.subscribers)
        setMeta(data.data.meta)
      })
      .catch((requestError) => {
        if (!axios.isCancel(requestError)) {
          setError(requestError.response?.data?.message || requestError.message || 'Could not load subscribers.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [debouncedSearch, status, page, refreshKey])

  const handleUnsubscribe = async (subscriber) => {
    if (!window.confirm(`Unsubscribe ${subscriber.email} from future newsletter emails?`)) return

    setUpdatingId(subscriber._id)
    try {
      const { data } = await axios.patch('/api/subscribe/subscribers', {
        subscriberId: subscriber._id,
        status: 'unsubscribed',
      })
      if (!data.success) throw new Error(data.message || 'Could not update subscription status.')
      showToast('success', data.message)
      if (status === 'subscribed' && subscribers.length === 1) {
        setPage((current) => Math.min(current, Math.max(1, Math.ceil((meta.total - 1) / meta.limit))))
      }
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      showToast('error', requestError.response?.data?.message || requestError.message || 'Could not update subscription status.')
    } finally {
      setUpdatingId('')
    }
  }

  const pageCount = Math.max(1, Math.ceil(meta.total / meta.limit))
  const exportHref = `/api/subscribe/export?status=${status}`

  return (
    <div>
      <BreadCrumb breadcrumbData={breadcrumbData} />

      <Card className="gap-0 rounded shadow-sm">
        <CardHeader className="border-b px-3 pt-3 [.border-b]:pb-3">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-semibold">Newsletter Subscribers</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {meta.subscribedCount} subscribed · {meta.unsubscribedCount} unsubscribed
              </p>
            </div>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <a href={exportHref}>
                <Download aria-hidden="true" />
                Export CSV
              </a>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-3 pt-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Search subscriber emails"
                aria-label="Search subscriber emails"
                className="pl-9"
              />
            </div>
            <label className="sr-only" htmlFor="newsletter-status-filter">Filter by status</label>
            <select
              id="newsletter-status-filter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setPage(1)
              }}
              className="h-10 rounded-md border bg-background px-3 text-sm sm:w-48"
            >
              <option value="all">All statuses</option>
              <option value="subscribed">Subscribed</option>
              <option value="unsubscribed">Unsubscribed</option>
            </select>
          </div>

          {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">Email</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Consent recorded</th>
                  <th scope="col" className="px-4 py-3">Subscribed</th>
                  <th scope="col" className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading subscribers…</td></tr>
                ) : subscribers.length ? subscribers.map((subscriber) => (
                  <tr key={subscriber._id}>
                    <td className="px-4 py-3 font-medium">{subscriber.email}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        subscriber.status === 'subscribed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {subscriber.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatDate(subscriber.consentAt)}</td>
                    <td className="px-4 py-3">{formatDate(subscriber.subscribedAt)}</td>
                    <td className="px-4 py-3">
                      {subscriber.status === 'subscribed' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updatingId === subscriber._id}
                          onClick={() => handleUnsubscribe(subscriber)}
                        >
                          {updatingId === subscriber._id ? 'Updating…' : 'Unsubscribe'}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Requires subscriber consent to rejoin</span>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No subscribers found.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 pb-2 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              {meta.total ? `Page ${page} of ${pageCount} · ${meta.total} subscribers` : 'No subscribers'}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>
                Previous
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={page >= pageCount || loading} onClick={() => setPage((current) => current + 1)}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
