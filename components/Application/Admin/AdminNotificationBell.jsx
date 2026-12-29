'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import axios from 'axios'
import { Bell } from 'lucide-react'
import { ADMIN_NOTIFICATION_SHOW } from '@/routes/AdminPanelRoutes'

export default function AdminNotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0)

  const loadCount = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/admin/notifications')
      if (data.success) setUnreadCount(data.data.unreadCount || 0)
    } catch (error) {
      console.error('Admin notification count could not be loaded:', error.message)
    }
  }, [])

  useEffect(() => {
    loadCount()
    const interval = window.setInterval(loadCount, 60000)
    window.addEventListener('focus', loadCount)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', loadCount)
    }
  }, [loadCount])

  return (
    <Link href={ADMIN_NOTIFICATION_SHOW} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} className="relative flex size-9 items-center justify-center rounded-md hover:bg-muted">
      <Bell size={19} />
      {unreadCount > 0 && <span className="absolute right-0 top-0 flex min-w-4 -translate-y-0.5 translate-x-0.5 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold leading-4 text-destructive-foreground">{unreadCount > 9 ? '9+' : unreadCount}</span>}
    </Link>
  )
}
