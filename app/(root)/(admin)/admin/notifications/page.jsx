'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import axios from 'axios'
import { AlertTriangle, Bell, CheckCheck, LoaderCircle, ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await axios.get('/api/admin/notifications')
      if (!data.success) throw new Error(data.message || 'Notifications could not be loaded.')
      setNotifications(data.data.notifications || [])
      setUnreadCount(data.data.unreadCount || 0)
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Notifications could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadNotifications() }, [loadNotifications])

  const visibleNotifications = useMemo(
    () => filter === 'unread' ? notifications.filter((item) => !item.readAt) : notifications,
    [filter, notifications]
  )

  const markAllRead = async () => {
    try {
      await axios.patch('/api/admin/notifications', { all: true })
      const readAt = new Date().toISOString()
      setNotifications((current) => current.map((item) => ({ ...item, readAt })))
      setUnreadCount(0)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Notifications could not be updated.')
    }
  }

  const markOneRead = async (notification) => {
    if (notification.readAt) return
    try {
      await axios.patch('/api/admin/notifications', { id: notification._id })
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item))
      setUnreadCount((count) => Math.max(0, count - 1))
    } catch (requestError) {
      console.error('Could not mark notification as read:', requestError.message)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Bell size={21} /></span>
            <div>
              <h1 className="text-2xl font-bold">Notifications</h1>
              <p className="mt-1 text-sm text-muted-foreground">New orders, low stock alerts, and store activity sent to your admin account.</p>
            </div>
          </div>
          <Button type="button" variant="outline" disabled={!unreadCount} onClick={markAllRead} className="gap-2">
            <CheckCheck size={16} /> Mark all as read {unreadCount ? `(${unreadCount})` : ''}
          </Button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex gap-2 border-b px-4 py-3">
          {['all', 'unread'].map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${filter === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>{value}{value === 'unread' ? ` (${unreadCount})` : ''}</button>)}
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"><LoaderCircle size={17} className="animate-spin" /> Loading notifications...</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-destructive">{error}</div>
        ) : visibleNotifications.length ? (
          <ul className="divide-y">
            {visibleNotifications.map((notification) => (
              <li key={notification._id} className={`px-4 py-4 sm:px-6 ${notification.readAt ? '' : 'bg-primary/[0.035]'}`}>
                <div className="flex items-start gap-3">
                  <span className={`mt-1 flex size-9 shrink-0 items-center justify-center rounded-full ${notification.readAt ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'}`}>{notification.type === 'low_stock' ? <AlertTriangle size={16} /> : <ShoppingBag size={16} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{notification.title}</h2>
                      {!notification.readAt && <span className="size-2 rounded-full bg-primary" aria-label="Unread" />}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
                    <time className="mt-2 block text-xs text-muted-foreground" dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time>
                  </div>
                  <Link href={notification.href} onClick={() => markOneRead(notification)} className="shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">View</Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-12 text-center">
            <Bell size={26} className="mx-auto text-muted-foreground" />
            <p className="mt-3 font-semibold">{filter === 'unread' ? 'You are all caught up.' : 'No notifications yet.'}</p>
            <p className="mt-1 text-sm text-muted-foreground">New orders and low stock alerts will appear here automatically.</p>
          </div>
        )}
      </section>
    </div>
  )
}
