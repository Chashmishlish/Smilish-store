'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ChevronDown, ChevronUp, FileText, MapPin, ReceiptText } from 'lucide-react'
import imgPlaceholder from '@/public/assests/images/img-placeholder.webp'
import { WEBSITE_PRODUCT_DETAILS } from '@/routes/WebsiteRoute'
import PurchasedOrderReviews from '@/components/Application/Website/PurchasedOrderReviews'

const formatPKR = (value) => (Number(value) || 0).toLocaleString('en-PK', {
  style: 'currency',
  currency: 'PKR',
})

const OrderDetailsView = ({ order }) => {
  const [shippingOpen, setShippingOpen] = useState(false)
  const [showAllProducts, setShowAllProducts] = useState(false)
  const products = Array.isArray(order?.products) ? order.products : []
  const status = String(order?.status || 'pending').toLowerCase()
  const customerName = [order?.firstName, order?.lastName].filter(Boolean).join(' ')
  const shippingAddress = [order?.address, order?.city].filter(Boolean).join(', ')
  const visibleProducts = showAllProducts ? products : products.slice(0, 2)
  const statusClasses = status === 'completed'
    ? 'bg-emerald-100 text-emerald-700'
    : status === 'pending'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-rose-100 text-rose-700'

  const addressRows = [
    ['Name', customerName],
    ['Email', order?.email],
    ['Contact number', order?.phone],
    ['Alternate number', order?.altPhone],
    ['Address', order?.address],
    ['Country', order?.country],
    ['State / Province', order?.state],
    ['City', order?.city],
    ['Postal code', order?.pincode],
    ['Street / House', order?.street],
    ['Apartment / Floor', order?.apartment],
    ['Landmark', order?.landmark],
    ['Order note', order?.ordernote],
  ].filter(([, value]) => value)

  return (
    <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.9fr)]">
      <div className="min-w-0 space-y-6">
        <section className="rounded-3xl border border-pink-100 bg-gradient-to-br from-pink-50 to-rose-50 p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pink-100 text-xl font-bold text-pink-600" aria-hidden="true">✓</span>
              <div>
                <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Order Details</h2>
                <p className="mt-1 text-sm text-slate-600 sm:text-base">Thank you{customerName ? `, ${customerName}` : ''}! Your order has been placed.</p>
              </div>
            </div>
            <span className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClasses}`}>{status}</span>
          </div>
          <div className="mt-6 grid gap-4 border-t border-pink-200/70 pt-5 text-sm sm:grid-cols-3">
            <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Order ID</p><p className="mt-1 break-all font-semibold text-slate-900">{order?.order_id || '—'}</p></div>
            <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Payment</p><p className="mt-1 font-semibold text-slate-900">{order?.paymentMethod === 'COD' ? 'Cash on Delivery' : order?.paymentMethod || '—'}</p></div>
            <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Transaction ID</p><p className="mt-1 break-all font-semibold text-slate-900">{order?.payment_id || '—'}</p></div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900">Order Items</h2>
            <span className="rounded-full bg-pink-100 px-3 py-1 text-sm font-semibold text-pink-700">{products.length} {products.length === 1 ? 'item' : 'items'}</span>
          </div>
          {products.length ? (
            <div className="divide-y divide-slate-100">
              {visibleProducts.map((product, index) => {
                const variant = product?.variantId || {}
                const productInfo = product?.productId || {}
                const optionSummary = (variant.optionValues || []).map((option) => `${option.label}: ${option.value}`).join(' · ')
                  || [variant.color, variant.size].filter(Boolean).join(' · ')
                const imageSrc = variant?.media?.[0]?.secure_url || imgPlaceholder.src

                return (
                  <article key={variant?._id || product?._id || `${productInfo?.name || 'item'}-${index}`} className="flex min-w-0 items-center gap-3 py-4 sm:gap-4">
                    <Image src={imageSrc} width={76} height={88} alt={productInfo?.name || 'Order item'} className="h-[76px] w-[68px] shrink-0 rounded-xl border border-slate-100 object-cover sm:h-[88px] sm:w-[76px]" />
                    <div className="min-w-0 flex-1">
                      {productInfo?.slug ? <Link href={WEBSITE_PRODUCT_DETAILS(productInfo.slug)} className="line-clamp-2 font-semibold text-slate-900 hover:text-pink-600">{productInfo.name}</Link> : <h3 className="line-clamp-2 font-semibold text-slate-900">{productInfo?.name || product?.name || 'Product'}</h3>}
                      {optionSummary && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{optionSummary}</p>}
                      <p className="mt-1 text-sm text-slate-500">Qty {product?.qty}</p>
                    </div>
                    <p className="shrink-0 text-right text-sm font-semibold text-slate-900 sm:text-base">{formatPKR((Number(product?.sellingPrice) || 0) * (Number(product?.qty) || 0))}</p>
                  </article>
                )
              })}
            </div>
          ) : <p className="py-5 text-sm text-slate-500">No order items were found.</p>}
          {products.length > 2 && (
            <button type="button" onClick={() => setShowAllProducts((show) => !show)} aria-expanded={showAllProducts} className="mx-auto mt-3 flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-pink-300 hover:bg-pink-50">
              {showAllProducts ? 'Show less' : `See more (${products.length - 2} more items)`}
              {showAllProducts ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
            </button>
          )}
        </section>

        <PurchasedOrderReviews orderId={order?.order_id} />

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-center gap-3">
              <MapPin className="shrink-0 text-pink-600" size={24} aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Shipping Details</h2>
                <p className="mt-1 truncate text-sm text-slate-500">{customerName || order?.email || 'Delivery address'}{shippingAddress ? ` · ${shippingAddress}` : ''}</p>
              </div>
            </div>
            <button type="button" onClick={() => setShippingOpen((open) => !open)} aria-expanded={shippingOpen} className="flex shrink-0 items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2">
              {shippingOpen ? 'Close' : 'Open'}
              {shippingOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
            </button>
          </div>
          {shippingOpen && (
            <div className="border-t border-slate-100 px-5 pb-5 sm:px-6 sm:pb-6">
              <dl className="divide-y divide-slate-100">
                {addressRows.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(110px,0.7fr)_minmax(0,1.3fr)] gap-3 py-3 text-sm"><dt className="font-medium text-slate-500">{label}</dt><dd className="break-words text-right text-slate-900">{value}</dd></div>)}
              </dl>
            </div>
          )}
        </section>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-24">
        <section className="overflow-hidden rounded-3xl border border-slate-200 border-t-4 border-t-pink-600 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex items-center gap-3"><ReceiptText className="text-slate-800" size={24} aria-hidden="true" /><h2 className="text-xl font-bold text-slate-900">Order Summary</h2></div>
          <dl className="space-y-5 text-sm sm:text-base">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Subtotal</dt><dd className="text-right font-semibold text-slate-900">{formatPKR(order?.subTotal)}</dd></div>
            {Number(order?.discount) > 0 && <div className="flex justify-between gap-4"><dt className="text-slate-500">Discount</dt><dd className="text-right font-semibold text-pink-600">- {formatPKR(order.discount)}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Coupon discount{order?.couponCode ? ` (${order.couponCode})` : ''}</dt><dd className="text-right font-semibold text-slate-900">{formatPKR(order?.couponDiscountAmount)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Delivery charges</dt><dd className={`text-right font-semibold ${Number(order?.deliveryCharges) === 0 ? 'text-emerald-700' : 'text-slate-900'}`}>{Number(order?.deliveryCharges) === 0 ? 'FREE' : formatPKR(order?.deliveryCharges)}</dd></div>
            <div className="flex justify-between gap-4 border-t border-dashed border-slate-200 pt-5 text-lg font-bold"><dt className="text-slate-900">Total</dt><dd className="text-right text-pink-600">{formatPKR(order?.totalAmount)}</dd></div>
          </dl>
          <div className="mt-6 border-t border-dashed border-slate-200 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3"><FileText className="text-slate-500" size={23} aria-hidden="true" /><div><p className="font-semibold text-slate-900">Order invoice</p><p className="text-sm text-slate-500">PDF receipt</p></div></div>
              <Link href={`/invoice/${encodeURIComponent(order?.order_id || '')}`} className="rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-700">Generate</Link>
            </div>
          </div>
        </section>
      </aside>
    </main>
  )
}

export default OrderDetailsView
