'use client'

import UserPanelLayout from '@/components/Application/Website/UserPanelLayout'
import useFetch from '@/hooks/useFetch'
import { WEBSITE_ORDER_DETAILS, WEBSITE_SHOP, USER_PROFILE, USER_ORDERS } from '@/routes/WebsiteRoute'
import Link from 'next/link'
import { ArrowRight, PackageCheck, ShoppingBag, ShoppingCart } from 'lucide-react'
import { useSelector } from 'react-redux'

function formatAmount(value) {
  return Number(value || 0).toLocaleString('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 })
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  return new Date(value).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function MyAccount() {
  const { data: dashboardResponse, loading } = useFetch('/api/dashboard/user')
  const auth = useSelector((store) => store.authStore?.auth)
  const cart = useSelector((store) => store.cartStore)
  const dashboard = dashboardResponse?.data || {}
  const recentOrders = dashboard.recentOrders || []

  return (
    <UserPanelLayout>
      <div className="space-y-7">
        <header className="rounded-2xl bg-gradient-to-br from-[#f8eee9] via-[#fbf6f2] to-[#f3e6e4] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a75e70]">Your account</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#292323] sm:text-4xl">Welcome back{auth?.name ? `, ${auth.name.split(' ')[0]}` : ''}</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#766c68]">Keep up with your orders, update your delivery details, and get back to the things you love.</p>
          <Link href={USER_PROFILE} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#a75e70] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#914d60]">Manage profile <ArrowRight size={15} /></Link>
        </header>

        <section aria-label="Account overview" className="grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Orders placed', value: dashboard.totalOrder ?? 0, icon: ShoppingBag, href: USER_ORDERS },
            { label: 'Items in cart', value: cart?.count ?? 0, icon: ShoppingCart, href: '/cart' },
            { label: 'Recent orders', value: recentOrders.length, icon: PackageCheck, href: USER_ORDERS },
          ].map(({ label, value, icon: Icon, href }) => (
            <Link key={label} href={href} className="group rounded-2xl border border-[#eee7e3] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#d9bdba] hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-sm text-[#817777]">{label}</p><p className="mt-2 text-3xl font-semibold text-[#292323]">{value}</p></div>
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#f8eeeb] text-[#a75e70]"><Icon size={20} /></span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#a75e70]">View <ArrowRight size={13} className="transition group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#eee7e3] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee7e3] px-5 py-4 sm:px-6">
            <div><h2 className="font-serif text-xl font-semibold text-[#292323]">Recent orders</h2><p className="mt-1 text-xs text-[#8b807c]">Your latest purchases at a glance</p></div>
            <Link href={USER_ORDERS} className="inline-flex items-center gap-1 text-xs font-semibold text-[#a75e70] hover:underline">All orders <ArrowRight size={14} /></Link>
          </div>
          {loading ? (
            <div className="space-y-3 p-5">{[0, 1, 2].map((key) => <div key={key} className="h-16 animate-pulse rounded-xl bg-[#f7f3f0]" />)}</div>
          ) : recentOrders.length ? (
            <div className="divide-y divide-[#f0eae6]">
              {recentOrders.slice(0, 5).map((order) => (
                <Link key={order._id} href={WEBSITE_ORDER_DETAILS(order.order_id)} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-[#fdfaf8] sm:px-6">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#332c29]">Order {order.order_id}</p><p className="mt-1 text-xs text-[#8b807c]">{formatDate(order.createdAt)} · {order.products?.length || 0} items</p></div>
                  <div className="flex items-center gap-4"><span className="text-sm font-semibold text-[#332c29]">{formatAmount(order.totalAmount)}</span><ArrowRight size={16} className="text-[#a75e70]" /></div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center sm:px-6">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#f8eeeb] text-[#a75e70]"><ShoppingBag size={21} /></span>
              <h3 className="mt-4 font-semibold text-[#332c29]">No orders yet</h3>
              <p className="mt-1 text-sm text-[#827773]">Your orders will show up here after checkout.</p>
              <Link href={WEBSITE_SHOP} className="mt-4 inline-flex rounded-full border border-[#d8b6b5] px-5 py-2.5 text-xs font-semibold text-[#8d5361] hover:bg-[#fbf2f0]">Explore the shop</Link>
            </div>
          )}
        </section>
      </div>
    </UserPanelLayout>
  )
}
