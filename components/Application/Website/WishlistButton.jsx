'use client'

import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { getWishlist, saveWishlist, wishlistEventName } from '@/lib/wishlist'

export default function WishlistButton({ product, className = '' }) {
  const [isSaved, setIsSaved] = useState(false)

  useEffect(() => {
    const sync = () => setIsSaved(getWishlist().some((item) => String(item._id) === String(product?._id)))
    sync()
    window.addEventListener(wishlistEventName(), sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(wishlistEventName(), sync)
      window.removeEventListener('storage', sync)
    }
  }, [product?._id])

  const toggleWishlist = (event) => {
    event.preventDefault()
    event.stopPropagation()
    const wishlist = getWishlist()
    const nextWishlist = isSaved
      ? wishlist.filter((item) => String(item._id) !== String(product._id))
      : [...wishlist, {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        sellingPrice: product.sellingPrice,
        media: product.media?.map((media) => ({
          secure_url: media.secure_url,
          alt: media.alt,
          title: media.title,
        })) || [],
      }]
    saveWishlist(nextWishlist)
    setIsSaved(!isSaved)
  }

  return (
    <button
      type="button"
      aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={isSaved}
      onClick={toggleWishlist}
      className={`flex size-9 items-center justify-center rounded-full bg-white/95 text-[#292725] shadow-sm transition hover:scale-105 hover:text-[#bc506d] ${className}`}
    >
      <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
    </button>
  )
}
