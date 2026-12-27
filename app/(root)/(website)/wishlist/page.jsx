'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductBox from '@/components/Application/Website/ProductBox'
import { getWishlist, wishlistEventName } from '@/lib/wishlist'
import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'

export default function WishlistPage() {
  const [products, setProducts] = useState([])

  useEffect(() => {
    const sync = () => setProducts(getWishlist())
    sync()
    window.addEventListener(wishlistEventName(), sync)
    return () => window.removeEventListener(wishlistEventName(), sync)
  }, [])

  return (
    <section className="mx-auto min-h-[55vh] max-w-[1440px] px-4 py-10 sm:px-7 sm:py-16 lg:px-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a75e70]">Your shortlist</p>
      <h1 className="mt-2 text-3xl font-semibold">Wishlist</h1>
      {products.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => <ProductBox key={product._id} product={product} />)}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl bg-[#f1eee8] px-5 py-12 text-center">
          <p className="font-medium">Your wishlist is waiting for its first favorite.</p>
          <Link href={WEBSITE_SHOP} className="mt-5 inline-flex rounded-full bg-[#20211f] px-5 py-3 text-sm font-semibold text-white">
            Explore the collection
          </Link>
        </div>
      )}
    </section>
  )
}
