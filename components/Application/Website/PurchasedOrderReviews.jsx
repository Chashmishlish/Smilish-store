'use client'

import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import { CldUploadWidget } from 'next-cloudinary'
import { Camera, Check, ImagePlus, MessageSquareText, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { showToast } from '@/lib/showToast'
import ReviewSuggestions from '@/components/Application/Website/ReviewSuggestions'

export const MAX_REVIEW_PHOTOS = 5

export function ReviewPhotoSource({ source, disabled, onUploaded }) {
  const isCamera = source === 'camera'
  return (
    <CldUploadWidget
      signatureEndpoint="/api/review/upload-signature"
      uploadPreset={process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET}
      onSuccess={(result) => {
        const info = result?.info
        if (!info?.secure_url || !info?.public_id || !info?.asset_id) return
        onUploaded({
          asset_id: info.asset_id,
          public_id: info.public_id,
          secure_url: info.secure_url,
          path: info.path || info.public_id,
          thumbnail_url: info.thumbnail_url || info.secure_url,
        })
      }}
      options={{
        multiple: true,
        maxFiles: MAX_REVIEW_PHOTOS,
        sources: [source],
        resourceType: 'image',
        folder: 'reviews',
      }}
    >
      {({ open }) => (
        <Button type="button" variant="outline" disabled={disabled} onClick={() => open({ sources: [source] })} className="rounded-full border-[#e8d9d4] text-[#735d57]">
          {isCamera ? <Camera size={15} /> : <ImagePlus size={15} />}
          {isCamera ? 'Use camera' : 'Choose photos'}
        </Button>
      )}
    </CldUploadWidget>
  )
}

export default function PurchasedOrderReviews({ orderId }) {
  const [items, setItems] = useState([])
  const [canReview, setCanReview] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeProductId, setActiveProductId] = useState('')
  const [drafts, setDrafts] = useState({})
  const [savingProductId, setSavingProductId] = useState('')

  const loadPurchasedItems = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await axios.get(`/api/review/purchased?orderId=${encodeURIComponent(orderId)}`)
      if (!data.success) throw new Error(data.message || 'Purchased items could not be loaded.')
      setItems(data.data.items || [])
      setCanReview(Boolean(data.data.canReview))
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        setError('')
      } else {
        setError(requestError.response?.data?.message || requestError.message || 'Reviews could not be loaded.')
      }
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => { loadPurchasedItems() }, [loadPurchasedItems])

  const updateDraft = (productId, update) => {
    setDrafts((current) => ({
      ...current,
      [productId]: { rating: 0, review: '', images: [], ...current[productId], ...update },
    }))
  }

  const addPhoto = (productId, image) => {
    setDrafts((current) => {
      const draft = current[productId] || { rating: 0, review: '', images: [] }
      if (draft.images.length >= MAX_REVIEW_PHOTOS) {
        showToast('error', `You can add up to ${MAX_REVIEW_PHOTOS} photos.`)
        return current
      }
      if (draft.images.some((item) => item.public_id === image.public_id)) return current
      return { ...current, [productId]: { ...draft, images: [...draft.images, image] } }
    })
  }

  const submitReview = async (productId) => {
    const draft = drafts[productId] || { rating: 0, review: '', images: [] }
    if (!draft.rating) return showToast('error', 'Choose a star rating first.')
    setSavingProductId(productId)
    try {
      const { data } = await axios.post('/api/review/purchased', {
        orderId,
        productId,
        rating: draft.rating,
        review: draft.review,
        images: draft.images,
      })
      if (!data.success) throw new Error(data.message || 'Your review could not be saved.')
      showToast('success', data.message)
      setActiveProductId('')
      setDrafts((current) => ({ ...current, [productId]: { rating: 0, review: '', images: [] } }))
      await loadPurchasedItems()
    } catch (requestError) {
      showToast('error', requestError.response?.data?.message || requestError.message || 'Your review could not be saved.')
    } finally {
      setSavingProductId('')
    }
  }

  if (loading) return <section className="rounded-3xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading review options…</section>
  if (!items.length && !error) return null
  if (error) return null

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-600"><MessageSquareText size={19} /></span>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Your product feedback</h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">Rate each item you received. A comment or photo is optional.</p>
        </div>
      </div>

      {!canReview && <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">You can leave a review after this order is marked delivered.</p>}
      <div className="space-y-3">
        {items.map((item) => {
          const draft = drafts[item.productId] || { rating: 0, review: '', images: [] }
          return (
            <article key={item.productId} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900">{item.name}</h3>
                  {item.review ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">{item.review.rating} <Star size={14} fill="currentColor" /></span>
                      <span>Thanks, your verified purchase review is saved.</span>
                    </div>
                  ) : <p className="mt-1 text-xs text-slate-500">Verified purchase</p>}
                </div>
                {item.review ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Check size={14} /> Reviewed</span>
                ) : canReview && (
                  <Button type="button" variant="outline" onClick={() => setActiveProductId(activeProductId === item.productId ? '' : item.productId)} className="rounded-full border-pink-200 text-pink-700 hover:bg-pink-50">
                    {activeProductId === item.productId ? 'Close review' : 'Rate this item'}
                  </Button>
                )}
              </div>

              {!item.review && canReview && activeProductId === item.productId && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-sm font-medium text-slate-700">Your rating <span className="text-rose-600">*</span></p>
                  <div className="mt-1 flex items-center gap-1" role="radiogroup" aria-label={`Rate ${item.name}`}>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button key={rating} type="button" role="radio" aria-checked={draft.rating === rating} aria-label={`${rating} star${rating > 1 ? 's' : ''}`} onClick={() => updateDraft(item.productId, { rating })} className="rounded p-1 text-amber-500 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500">
                        <Star size={27} fill={draft.rating >= rating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>

                  <label htmlFor={`order-review-${item.productId}`} className="mt-4 block text-sm font-medium text-slate-700">Comment <span className="font-normal text-slate-400">(optional)</span></label>
                  <Textarea id={`order-review-${item.productId}`} value={draft.review} onChange={(event) => updateDraft(item.productId, { review: event.target.value })} maxLength={1000} rows={3} placeholder="What did you think of this item?" className="mt-2 resize-y rounded-xl" />
                  <ReviewSuggestions value={draft.review} onSelect={(review) => updateDraft(item.productId, { review })} />

                  <div className="mt-4 flex flex-wrap gap-2">
                    <ReviewPhotoSource source="local" disabled={draft.images.length >= MAX_REVIEW_PHOTOS} onUploaded={(image) => addPhoto(item.productId, image)} />
                    <ReviewPhotoSource source="camera" disabled={draft.images.length >= MAX_REVIEW_PHOTOS} onUploaded={(image) => addPhoto(item.productId, image)} />
                    <span className="self-center text-xs text-slate-500">Optional · up to {MAX_REVIEW_PHOTOS} photos</span>
                  </div>
                  {draft.images.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {draft.images.map((image) => (
                        <div key={image.public_id} className="relative size-16 overflow-hidden rounded-lg border border-slate-200">
                          <Image src={image.secure_url} alt="Selected review photo" fill unoptimized className="object-cover" />
                          <button type="button" onClick={() => updateDraft(item.productId, { images: draft.images.filter((current) => current.public_id !== image.public_id) })} aria-label="Remove photo" className="absolute right-1 top-1 rounded-full bg-black/65 px-1.5 text-xs leading-5 text-white">×</button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex justify-end">
                    <Button type="button" disabled={!draft.rating || savingProductId === item.productId} onClick={() => submitReview(item.productId)} className="rounded-full bg-pink-600 px-6 text-white hover:bg-pink-700">
                      {savingProductId === item.productId ? 'Submitting…' : 'Submit review'}
                    </Button>
                  </div>
                </div>
              )}
              {item.review?.review && <p className="mt-3 text-sm leading-6 text-slate-600">{item.review.review}</p>}
              {item.review?.images?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">{item.review.images.map((image) => image.secure_url && <Image key={image._id} src={image.secure_url} width={72} height={72} alt={image.alt || 'Review photo'} unoptimized className="size-[72px] rounded-lg border border-slate-200 object-cover" />)}</div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
