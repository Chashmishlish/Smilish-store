'use client'

import { useState } from 'react'
import Loading from '@/components/Application/loading'
import UserPanelLayout from '@/components/Application/Website/UserPanelLayout'
import OrderReviewDialog from '@/components/Application/Website/OrderReviewDialog'
import useFetch from '@/hooks/useFetch'
import { WEBSITE_ORDER_DETAILS, WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import Link from 'next/link'
import { ArrowRight, CalendarDays, MessageSquareText, PackageCheck, ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSelector } from 'react-redux'

function formatAmount(value) {
  return Number(value || 0).toLocaleString('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 })
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Date unavailable'
}

function statusStyle(status = 'pending') {
  const value = String(status).toLowerCase()
  if (['delivered', 'completed'].includes(value)) return 'bg-[#edf6ef] text-[#477451]'
  if (['cancelled', 'canceled', 'failed'].includes(value)) return 'bg-[#fbebea] text-[#a34843]'
  if (['shipped', 'processing'].includes(value)) return 'bg-[#eef2fa] text-[#4c6596]'
  return 'bg-[#fbf2e5] text-[#98713a]'
}

export default function Orders() {
  const [reviewOrder, setReviewOrder] = useState(null)
  const userId = useSelector((store) => store.authStore.auth?._id || '')
  const { data: orderResponse, loading } = useFetch('/api/user-order')
  const orders = orderResponse?.data || []

  return (
    <UserPanelLayout>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#eee7e3] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a75e70]">Your purchases</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#292323]">Orders</h1>
            <p className="mt-2 text-sm text-[#827773]">Track your orders and open the details whenever you need them.</p>
          </div>
          <span className="rounded-full bg-[#f8eeeb] px-4 py-2 text-xs font-semibold text-[#925767]">{orders.length} {orders.length === 1 ? 'order' : 'orders'}</span>
        </header>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center"><Loading /></div>
        ) : orders.length ? (
          <div className="space-y-3">
            {orders.map((order) => (
              <article key={order._id} className="rounded-2xl border border-[#eee7e3] bg-white p-4 transition hover:border-[#decac5] hover:shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#8b807c]">Order number</p>
                    <h2 className="mt-1 break-all text-base font-semibold text-[#332c29]">{order.order_id}</h2>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#827773]"><CalendarDays size={14} /> {formatDate(order.createdAt)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(order.status)}`}>{order.status || 'Pending'}</span>
                </div>

                <div className="mt-4 grid gap-3 border-t border-[#f0eae6] pt-4 sm:grid-cols-3">
                  <div><p className="text-[11px] uppercase tracking-wide text-[#968984]">Items</p><p className="mt-1 text-sm font-semibold text-[#433a36]">{order.products?.length || 0} {order.products?.length === 1 ? 'item' : 'items'}</p></div>
                  <div><p className="text-[11px] uppercase tracking-wide text-[#968984]">Total</p><p className="mt-1 text-sm font-semibold text-[#433a36]">{formatAmount(order.totalAmount)}</p></div>
                  <div><p className="text-[11px] uppercase tracking-wide text-[#968984]">Payment</p><p className="mt-1 text-sm font-semibold text-[#433a36]">{order.paymentMethod || '—'}</p></div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#827773]">{order.products?.slice(0, 2).map((product) => product.name).filter(Boolean).join(', ')}{order.products?.length > 2 ? ` +${order.products.length - 2} more` : ''}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" onClick={() => setReviewOrder(order)} className="rounded-full border-[#d8b6b5] px-4 py-2.5 text-xs font-semibold text-[#925767]">
                      <MessageSquareText size={14} /> Review
                    </Button>
                    <Link href={WEBSITE_ORDER_DETAILS(order.order_id)} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#a75e70] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#914d60]">View order <ArrowRight size={14} /></Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#e7dcd7] bg-white px-5 py-14 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#f8eeeb] text-[#a75e70]"><PackageCheck size={23} /></span>
            <h2 className="mt-4 font-serif text-xl font-semibold text-[#332c29]">Your order list is empty</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#827773]">Once you place an order, its status and details will be available here.</p>
            <Link href={WEBSITE_SHOP} className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#d8b6b5] px-5 py-2.5 text-xs font-semibold text-[#8d5361] hover:bg-[#fbf2f0]"><ShoppingBag size={15} /> Browse the shop</Link>
          </div>
        )}
      </div>
      {reviewOrder && <OrderReviewDialog order={reviewOrder} userId={userId} open={Boolean(reviewOrder)} onOpenChange={(open) => { if (!open) setReviewOrder(null) }} />}
    </UserPanelLayout>
  )
}
