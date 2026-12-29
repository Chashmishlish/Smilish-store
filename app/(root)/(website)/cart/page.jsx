'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useDispatch, useSelector } from 'react-redux'
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WEBSITE_CHECKOUT, WEBSITE_PRODUCT_DETAILS, WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import { decreaseQuantity, increaseQuantity, removeFromCart } from '@/store/reducer/cartReducer'
import imgPlaceholder from '@/public/assests/images/img-placeholder.webp'

const formatPrice = (amount) => Number(amount || 0).toLocaleString('en-PK', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 0,
})

export default function CartPage() {
  const dispatch = useDispatch()
  const products = useSelector((store) => store.cartStore?.products || [])
  const subTotal = products.reduce((sum, product) => sum + Number(product.sellingPrice || 0) * Number(product.qty || 0), 0)

  return (
    <main className="min-h-[60vh] bg-[#fbfaf8]">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-7 sm:px-6 lg:px-8 lg:pt-10">
        <Link href={WEBSITE_SHOP} className="inline-flex items-center gap-2 text-sm font-medium text-[#766c68] transition hover:text-[#282321]">
          <ArrowLeft size={16} /> Continue shopping
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#e9e3dd] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a36b72]">Your selection</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#292522] sm:text-4xl">Shopping cart</h1>
          </div>
          <p className="text-sm text-[#766c68]">{products.length} {products.length === 1 ? 'item' : 'items'}</p>
        </div>

        {!products.length ? (
          <section className="mx-auto flex max-w-lg flex-col items-center py-20 text-center sm:py-28">
            <span className="flex size-16 items-center justify-center rounded-full bg-[#f0e9e4] text-[#796966]"><ShoppingBag size={27} strokeWidth={1.5} /></span>
            <h2 className="mt-5 text-xl font-semibold text-[#292522]">Your cart is empty</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[#766c68]">You haven’t added anything yet. Your selected pieces will show up here.</p>
          </section>
        ) : (
          <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-10">
            <section className="space-y-3" aria-label="Cart items">
              {products.map((product) => {
                const atStockLimit = product.stock !== null && product.stock !== undefined && product.qty >= product.stock
                const optionDescription = product.optionValues?.length
                  ? product.optionValues.map((option) => `${option.label}: ${option.value}`).join(' · ')
                  : [product.color && `Color: ${product.color}`, product.size && `Size: ${product.size}`].filter(Boolean).join(' · ')

                return (
                  <article key={product.variantId} className="rounded-2xl border border-[#e9e3dd] bg-white p-3 sm:p-4">
                    <div className="flex gap-3 sm:gap-5">
                      <Link href={WEBSITE_PRODUCT_DETAILS(product.url)} className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f4f0ec] sm:h-40 sm:w-32">
                        <Image src={product.media || imgPlaceholder.src} fill sizes="(max-width: 640px) 96px, 128px" alt={product.name || 'Product'} className="object-cover object-top" />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link href={WEBSITE_PRODUCT_DETAILS(product.url)} className="line-clamp-2 font-semibold text-[#292522] hover:underline">{product.name}</Link>
                            {optionDescription && <p className="mt-1.5 text-xs leading-5 text-[#766c68]">{optionDescription}</p>}
                            <p className="mt-2 text-sm font-medium text-[#514844]">{formatPrice(product.sellingPrice)}</p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${product.name} from cart`}
                            onClick={() => dispatch(removeFromCart({ productId: product.productId, variantId: product.variantId }))}
                            className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#8a7e79] transition hover:bg-[#f7eeee] hover:text-[#a33f50]"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>

                        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
                          <div>
                            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-[#887d78]">Quantity</p>
                            <div className="flex h-9 items-center rounded-full border border-[#ded7d1]">
                              <button type="button" aria-label="Decrease quantity" onClick={() => dispatch(decreaseQuantity({ productId: product.productId, variantId: product.variantId }))} className="flex size-9 items-center justify-center text-[#514844] hover:text-black"><Minus size={14} /></button>
                              <span className="w-7 text-center text-sm font-medium tabular-nums">{product.qty}</span>
                              <button type="button" aria-label="Increase quantity" disabled={atStockLimit} onClick={() => dispatch(increaseQuantity({ productId: product.productId, variantId: product.variantId }))} className="flex size-9 items-center justify-center text-[#514844] hover:text-black disabled:cursor-not-allowed disabled:opacity-35"><Plus size={14} /></button>
                            </div>
                          </div>
                          <p className="text-right text-sm font-semibold text-[#292522]">{formatPrice(Number(product.sellingPrice || 0) * Number(product.qty || 0))}</p>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </section>

            <aside className="rounded-2xl border border-[#e9e3dd] bg-white p-5 sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-lg font-semibold text-[#292522]">Order summary</h2>
              <div className="mt-5 space-y-3 border-b border-[#eee9e4] pb-5 text-sm">
                <div className="flex justify-between gap-4 text-[#6f6560]"><span>Subtotal</span><span className="font-medium text-[#292522]">{formatPrice(subTotal)}</span></div>
                <div className="flex justify-between gap-4 text-[#6f6560]"><span>Shipping</span><span>Calculated at checkout</span></div>
              </div>
              <div className="mt-4 flex justify-between gap-4 text-base font-semibold text-[#292522]"><span>Total</span><span>{formatPrice(subTotal)}</span></div>
              <p className="mt-1 text-xs text-[#887d78]">Shipping charges are calculated at checkout.</p>
              <Button type="button" asChild className="mt-6 h-12 w-full rounded-full bg-[#292522] text-white hover:bg-[#453b37]">
                <Link href={WEBSITE_CHECKOUT}>Proceed to checkout</Link>
              </Button>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
