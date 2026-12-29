'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import ProductBox from '@/components/Application/Website/ProductBox'
import { getWishlist, wishlistEventName } from '@/lib/wishlist'
import { WEBSITE_CHECKOUT, WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import { addIntoCart } from '@/store/reducer/cartReducer'
import { showToast } from '@/lib/showToast'

export default function WishlistPage() {
  const [products, setProducts] = useState([])
  const [busyId, setBusyId] = useState('')
  const [addedIds, setAddedIds] = useState([])
  const dispatch = useDispatch()
  const router = useRouter()

  const addWishlistProduct = async (product, checkout = false) => {
    if (busyId) return
    setBusyId(product._id)
    try {
      const { data } = await axios.get(`/api/product/details/${encodeURIComponent(product.slug)}`)
      const variant = data?.data?.variant
      if (!data?.success || !variant?._id) throw new Error(data?.message || 'This product is currently unavailable.')
      if (variant.stock !== null && variant.stock !== undefined && Number(variant.stock) < 1) {
        throw new Error('This product is out of stock.')
      }
      dispatch(addIntoCart({
        productId: data.data.product._id,
        variantId: variant._id,
        name: data.data.product.name,
        url: data.data.product.slug,
        size: variant.size,
        color: variant.color,
        optionValues: variant.optionValues || [],
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        discountPercentage: variant.discountPercentage || 0,
        media: variant.media?.[0]?.secure_url || data.data.product.media?.[0]?.secure_url,
        stock: variant.stock ?? null,
        qty: 1,
      }))
      setAddedIds((current) => current.includes(String(product._id)) ? current : [...current, String(product._id)])
      if (checkout) router.push(WEBSITE_CHECKOUT)
      else showToast('success', 'Added to cart.')
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message || 'Unable to add this product.')
    } finally {
      setBusyId('')
    }
  }

  useEffect(() => {
    const sync = () => setProducts(getWishlist())
    sync()
    window.addEventListener(wishlistEventName(), sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(wishlistEventName(), sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  return (
    <section className="mx-auto min-h-[55vh] max-w-[1440px] px-4 py-10 sm:px-7 sm:py-16 lg:px-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a75e70]">Your shortlist</p>
      <h1 className="mt-2 text-3xl font-semibold">Wishlist</h1>
      {products.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => <div key={product._id} className="min-w-0">
            <ProductBox product={product} />
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button type="button" disabled={Boolean(busyId)} onClick={() => addWishlistProduct(product)} className="rounded-full border border-[#292521] px-3 py-2 text-xs font-semibold disabled:opacity-50">{busyId === product._id ? 'Adding…' : addedIds.includes(String(product._id)) ? 'Added' : 'Add to cart'}</button>
              <button type="button" disabled={Boolean(busyId)} onClick={() => addWishlistProduct(product, true)} className="rounded-full bg-[#292521] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Checkout</button>
            </div>
          </div>)}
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
