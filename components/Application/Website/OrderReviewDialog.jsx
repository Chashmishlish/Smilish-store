'use client'

import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import { Check, FilePenLine, MessageSquareText, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MAX_REVIEW_PHOTOS, ReviewPhotoSource } from '@/components/Application/Website/PurchasedOrderReviews'
import ReviewSuggestions from '@/components/Application/Website/ReviewSuggestions'
import { showToast } from '@/lib/showToast'

const emptyDraft = { rating: 0, review: '', images: [] }

export default function OrderReviewDialog({ order, userId, open, onOpenChange }) {
  const [items, setItems] = useState([])
  const [canReview, setCanReview] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState({})
  const [savedDrafts, setSavedDrafts] = useState({})
  const [activeProductId, setActiveProductId] = useState('')
  const [savingProductId, setSavingProductId] = useState('')

  const draftStorageKey = `smilish-review-draft-v1:${userId || 'user'}:${order?.order_id || ''}`

  const loadItems = useCallback(async () => {
    if (!order?.order_id) return
    setLoading(true)
    setError('')
    try {
      const { data } = await axios.get(`/api/review/purchased?orderId=${encodeURIComponent(order.order_id)}`)
      if (!data.success) throw new Error(data.message || 'Review details could not be loaded.')
      setItems(data.data.items || [])
      setCanReview(Boolean(data.data.canReview))
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Review details could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [order?.order_id])

  useEffect(() => {
    if (!open) return
    let stored = {}
    try {
      const parsed = JSON.parse(window.localStorage.getItem(draftStorageKey) || '{}')
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) stored = parsed
    } catch {
      stored = {}
    }
    setDrafts(stored)
    setSavedDrafts(stored)
    setActiveProductId('')
    loadItems()
  }, [open, draftStorageKey, loadItems])

  const updateDraft = (productId, update) => {
    setDrafts((current) => ({
      ...current,
      [productId]: { ...emptyDraft, ...current[productId], ...update },
    }))
  }

  const addPhoto = (productId, image) => {
    setDrafts((current) => {
      const draft = { ...emptyDraft, ...current[productId] }
      if (draft.images.length >= MAX_REVIEW_PHOTOS) {
        showToast('error', `You can add up to ${MAX_REVIEW_PHOTOS} photos.`)
        return current
      }
      if (draft.images.some((item) => item.public_id === image.public_id)) return current
      return { ...current, [productId]: { ...draft, images: [...draft.images, image] } }
    })
  }

  const saveDraft = () => {
    try {
      window.localStorage.setItem(draftStorageKey, JSON.stringify(drafts))
      setSavedDrafts(drafts)
      showToast('success', 'Review draft saved on this device.')
      onOpenChange(false)
    } catch {
      showToast('error', 'Draft could not be saved in this browser.')
    }
  }

  const cancel = () => {
    setDrafts(savedDrafts)
    onOpenChange(false)
  }

  const submitReview = async (productId) => {
    const draft = { ...emptyDraft, ...drafts[productId] }
    if (!draft.rating) return showToast('error', 'Choose a star rating first.')
    setSavingProductId(productId)
    try {
      const { data } = await axios.post('/api/review/purchased', {
        orderId: order.order_id,
        productId,
        rating: draft.rating,
        review: draft.review,
        images: draft.images,
      })
      if (!data.success) throw new Error(data.message || 'Review could not be saved.')
      showToast('success', data.message || 'Review saved.')
      const remainingDrafts = { ...drafts }
      delete remainingDrafts[productId]
      setDrafts(remainingDrafts)
      setSavedDrafts(remainingDrafts)
      try {
        window.localStorage.setItem(draftStorageKey, JSON.stringify(remainingDrafts))
      } catch {}
      setActiveProductId('')
      await loadItems()
    } catch (requestError) {
      showToast('error', requestError.response?.data?.message || requestError.message || 'Review could not be saved.')
    } finally {
      setSavingProductId('')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => nextOpen ? onOpenChange(true) : cancel()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-[#eee7e3] bg-[#fffdfb] p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl text-[#332c29]"><MessageSquareText size={20} className="text-[#a75e70]" /> Review your order</DialogTitle>
          <DialogDescription>Order {order?.order_id}. Rate each item you received. You can save a draft and finish later.</DialogDescription>
        </DialogHeader>

        {loading ? <p className="py-8 text-center text-sm text-[#827773]">Loading purchased items...</p> : error ? (
          <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
        ) : (
          <div className="space-y-3">
            {!canReview && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">You can submit a review once this order is marked delivered. You can still save a draft now.</p>}
            {items.map((item) => {
              const draft = { ...emptyDraft, ...drafts[item.productId] }
              const isActive = activeProductId === item.productId
              return (
                <article key={item.productId} className="rounded-xl border border-[#eee7e3] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#332c29]">{item.name}</h3>
                      {item.review ? (
                        <p className="mt-1 flex items-center gap-1 text-sm text-[#8c6a28]">{item.review.rating} <Star size={14} fill="currentColor" /> <span className="ml-1 text-xs text-[#477451]">Review saved</span></p>
                      ) : draft.rating ? (
                        <p className="mt-1 text-xs text-[#8c6a28]">Draft: {draft.rating} star{draft.rating > 1 ? 's' : ''}</p>
                      ) : <p className="mt-1 text-xs text-[#827773]">Verified purchase</p>}
                    </div>
                    {item.review ? <span className="inline-flex items-center gap-1 rounded-full bg-[#edf6ef] px-3 py-1.5 text-xs font-semibold text-[#477451]"><Check size={13} /> Reviewed</span> : (
                      <Button type="button" variant="outline" onClick={() => setActiveProductId(isActive ? '' : item.productId)} className="rounded-full border-[#d8b6b5] text-[#925767]">
                        {isActive ? 'Close' : draft.rating || draft.review || draft.images.length ? 'Continue draft' : 'Rate item'}
                      </Button>
                    )}
                  </div>

                  {item.review && item.review.review && <p className="mt-3 whitespace-pre-line text-sm text-[#655b57]">{item.review.review}</p>}
                  {item.review?.images?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{item.review.images.map((image) => image?.secure_url && <Image key={image._id} src={image.secure_url} width={64} height={64} alt={image.alt || 'Review photo'} unoptimized className="size-16 rounded-lg border object-cover" />)}</div>}

                  {!item.review && isActive && (
                    <div className="mt-4 border-t border-[#f0eae6] pt-4">
                      <p className="text-sm font-medium text-[#514743]">Your rating <span className="text-rose-600">*</span></p>
                      <div className="mt-1 flex gap-1" role="radiogroup" aria-label={`Rate ${item.name}`}>
                        {[1, 2, 3, 4, 5].map((rating) => <button key={rating} type="button" role="radio" aria-checked={draft.rating === rating} aria-label={`${rating} star${rating > 1 ? 's' : ''}`} onClick={() => updateDraft(item.productId, { rating })} className="rounded p-1 text-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"><Star size={25} fill={draft.rating >= rating ? 'currentColor' : 'none'} /></button>)}
                      </div>
                      <label htmlFor={`my-order-review-${item.productId}`} className="mt-3 block text-sm font-medium text-[#514743]">Comment <span className="font-normal text-[#958984]">(optional)</span></label>
                      <Textarea id={`my-order-review-${item.productId}`} value={draft.review} maxLength={1000} rows={3} onChange={(event) => updateDraft(item.productId, { review: event.target.value })} placeholder="Share a few words about this item" className="mt-2 rounded-xl" />
                      <ReviewSuggestions value={draft.review} onSelect={(review) => updateDraft(item.productId, { review })} />
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <ReviewPhotoSource source="local" disabled={draft.images.length >= MAX_REVIEW_PHOTOS} onUploaded={(image) => addPhoto(item.productId, image)} />
                        <ReviewPhotoSource source="camera" disabled={draft.images.length >= MAX_REVIEW_PHOTOS} onUploaded={(image) => addPhoto(item.productId, image)} />
                        <span className="text-xs text-[#827773]">Optional, up to {MAX_REVIEW_PHOTOS} photos</span>
                      </div>
                      {draft.images.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{draft.images.map((image) => <div key={image.public_id} className="relative size-14 overflow-hidden rounded-lg border"><Image src={image.secure_url} alt="Selected review photo" fill unoptimized className="object-cover" /><button type="button" onClick={() => updateDraft(item.productId, { images: draft.images.filter((current) => current.public_id !== image.public_id) })} aria-label="Remove photo" className="absolute right-0.5 top-0.5 rounded-full bg-black/70 px-1.5 text-xs text-white">×</button></div>)}</div>}
                      <div className="mt-4 flex justify-end">
                        <Button type="button" disabled={!canReview || !draft.rating || savingProductId === item.productId} onClick={() => submitReview(item.productId)} className="rounded-full bg-[#a75e70] px-5 text-white hover:bg-[#914d60]">
                          {savingProductId === item.productId ? 'Saving...' : 'Save review'}
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
            {!items.length && <p className="py-8 text-center text-sm text-[#827773]">No purchased products were found for this order.</p>}
          </div>
        )}

        <DialogFooter className="mt-1 flex-row justify-end gap-2 border-t border-[#eee7e3] pt-4">
          <Button type="button" variant="outline" onClick={cancel} className="rounded-full">Cancel</Button>
          <Button type="button" variant="outline" onClick={saveDraft} disabled={loading || Boolean(error) || !Object.keys(drafts).length} className="rounded-full border-[#d8b6b5] text-[#925767]"><FilePenLine size={15} /> Save draft</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
