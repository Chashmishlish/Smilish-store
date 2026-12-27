const STORAGE_KEY = 'smilish-wishlist'
const CHANGE_EVENT = 'smilish-wishlist-updated'

export function getWishlist() {
  if (typeof window === 'undefined') return []
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function saveWishlist(products) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function wishlistEventName() {
  return CHANGE_EVENT
}
