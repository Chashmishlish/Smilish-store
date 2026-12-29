const STORAGE_KEY = 'smilish-wishlist'
const CHANGE_EVENT = 'smilish-wishlist-updated'

export function getWishlist() {
  if (typeof window === 'undefined') return []
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved)
      ? [...new Map(saved.filter((product) => product?._id).map((product) => [String(product._id), product])).values()]
      : []
  } catch {
    return []
  }
}

export function saveWishlist(products) {
  if (typeof window === 'undefined') return
  const uniqueProducts = [...new Map((Array.isArray(products) ? products : [])
    .filter((product) => product?._id)
    .map((product) => [String(product._id), product])).values()]
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueProducts))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function wishlistEventName() {
  return CHANGE_EVENT
}
