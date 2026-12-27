'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Bell, ChevronDown, Heart, Search, UserRound } from 'lucide-react'
import { FaBars, FaTimes } from 'react-icons/fa'
import Cart from './Cart'
import SearchPanel from './Search'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import logo from '@/public/assests/images/logo-bgb.png'
import userIcon from '@/public/assests/images/user.png'
import { USER_DASHBOARD, WEBSITE_HOME, WEBSITE_LOGIN, WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import { getWishlist, wishlistEventName } from '@/lib/wishlist'

const Header = () => {
  const auth = useSelector((store) => store.authStore.auth)
  const [categories, setCategories] = useState([])
  const [showSearch, setShowSearch] = useState(false)
  const [isMobileMenu, setIsMobileMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [wishlistCount, setWishlistCount] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [notificationError, setNotificationError] = useState('')

  useEffect(() => {
    let active = true
    axios.get('/api/category/navigation')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Categories could not be loaded.')
        if (active) setCategories(data.data)
      })
      .catch((error) => console.error('Category navigation error:', error.message))
    return () => { active = false }
  }, [])

  useEffect(() => {
    const syncWishlist = () => setWishlistCount(getWishlist().length)
    syncWishlist()
    window.addEventListener(wishlistEventName(), syncWishlist)
    return () => window.removeEventListener(wishlistEventName(), syncWishlist)
  }, [])

  useEffect(() => {
    if (!showNotifications || !auth) return
    let active = true
    setNotificationLoading(true)
    setNotificationError('')
    axios.get('/api/user-order/notifications')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Notifications could not be loaded.')
        if (active) setNotifications(data.data)
      })
      .catch((error) => {
        if (active) setNotificationError(error.response?.data?.message || error.message || 'Notifications could not be loaded.')
      })
      .finally(() => {
        if (active) setNotificationLoading(false)
      })
    return () => { active = false }
  }, [showNotifications, auth])

  const rootCategories = categories.filter((category) => !category.parentCategory)
  const childCategories = (categoryId) => categories.filter(
    (category) => String(category.parentCategory) === String(categoryId)
  )

  const closeMenu = () => setIsMobileMenu(false)
  const playClickFeedback = () => {
    if (typeof window !== 'undefined' && navigator.vibrate) navigator.vibrate(20)
  }
  const toggleSearch = () => {
    setShowSearch((current) => !current)
    setShowNotifications(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#eeece7] bg-[#faf9f6]/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-0 px-3 sm:gap-3 sm:px-7 lg:h-[78px] lg:px-12">
        <Link href={WEBSITE_HOME} aria-label="Smilish homepage" className="shrink-0">
          <Image src={logo} width={383} height={146} alt="Smilish" className="w-[94px] sm:w-[112px] lg:w-[128px]" priority />
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          <Link href={WEBSITE_SHOP} className="text-sm font-medium hover:text-[#a75e70]">New in</Link>
          {rootCategories.map((rootCategory) => (
            <div key={rootCategory._id} className="group relative flex h-[78px] items-center">
              <Link href={`${WEBSITE_SHOP}?category=${encodeURIComponent(rootCategory.slug)}`} className="flex items-center gap-1 text-sm font-medium hover:text-[#a75e70]">
                {rootCategory.name} {childCategories(rootCategory._id).length > 0 && <ChevronDown size={14} />}
              </Link>
              {childCategories(rootCategory._id).length > 0 && (
                <div className="invisible absolute left-0 top-[68px] min-w-48 translate-y-1 rounded-xl border border-[#eeece7] bg-white p-2 opacity-0 shadow-xl transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                {childCategories(rootCategory._id).map((category) => (
                  <div key={category._id}>
                    <Link href={`${WEBSITE_SHOP}?category=${category.slug}`} className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#f7f4ef]">
                      {category.name}
                    </Link>
                  </div>
                ))}
                </div>
              )}
            </div>
          ))}
          <Link href="/about-us" className="text-sm font-medium hover:text-[#a75e70]">Our story</Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center">
          <div className="flex items-center gap-0">
            <button type="button" onClick={toggleSearch} aria-label="Search products"
              className={`flex size-8 shrink-0 items-center justify-center rounded-full transition hover:bg-[#f1eee8] ${showSearch ? 'bg-[#f1eee8]' : ''}`}>
              <Search size={20} strokeWidth={1.7} />
            </button>
            <Cart />
            <Link href="/wishlist" aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ''}`}
              className="relative flex size-8 shrink-0 items-center justify-center rounded-full transition hover:bg-[#f1eee8]">
              <Heart size={20} strokeWidth={1.7} />
              {wishlistCount > 0 && <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-[#bd526d] text-[9px] font-semibold text-white">{wishlistCount}</span>}
            </Link>
            <div className="relative">
              <button type="button" onClick={() => { setShowNotifications((current) => !current); setShowSearch(false) }}
                aria-label="Notifications" aria-expanded={showNotifications}
                className="flex size-8 shrink-0 items-center justify-center rounded-full transition hover:bg-[#f1eee8]">
                <Bell size={20} strokeWidth={1.7} />
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-12 z-50 w-[min(290px,calc(100vw-2rem))] rounded-xl border border-[#eeece7] bg-white p-4 shadow-xl">
                  <h2 className="font-semibold">Notifications</h2>
                  {notificationLoading ? (
                    <p role="status" className="mt-3 text-sm text-gray-600">Loading updates...</p>
                  ) : notificationError ? (
                    <p role="alert" className="mt-3 text-sm text-red-600">{notificationError}</p>
                  ) : !auth ? (
                    <p className="mt-2 text-sm leading-5 text-gray-600">Sign in to see order updates.</p>
                  ) : notifications.length ? (
                    <ul className="mt-2 divide-y divide-[#eeece7]">
                      {notifications.map((notification) => (
                        <li key={notification._id} className="py-2">
                          <Link href={`/order-details/${notification.order_id}`} onClick={() => setShowNotifications(false)} className="block text-sm font-medium hover:text-[#a75e70]">
                            Order {notification.order_id}: {notification.status}
                          </Link>
                          <time className="mt-1 block text-xs text-gray-500" dateTime={notification.updatedAt}>
                            {new Date(notification.updatedAt).toLocaleDateString()}
                          </time>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm leading-5 text-gray-600">No order updates yet.</p>
                  )}
                  <Link href="/orders" onClick={() => setShowNotifications(false)} className="mt-3 inline-block text-sm font-semibold text-[#a75e70] underline underline-offset-4">
                    View your orders
                  </Link>
                </div>
              )}
            </div>
            <Link href={auth ? USER_DASHBOARD : WEBSITE_LOGIN} aria-label={auth ? 'My account' : 'Sign in'}
              className="flex size-8 shrink-0 items-center justify-center rounded-full transition hover:bg-[#f1eee8]">
              {auth ? <Avatar className="size-5"><AvatarImage src={auth?.avatar?.url || userIcon.src} alt="Account" /></Avatar> : <UserRound size={20} strokeWidth={1.7} />}
            </Link>
          </div>
          <button type="button" aria-label="Open menu" onClick={() => { setIsMobileMenu(true); playClickFeedback() }}
            aria-expanded={isMobileMenu}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-full transition-transform duration-200 hover:scale-110">
            <div className={`transition-transform duration-300 ${isMobileMenu ? 'rotate-90' : ''}`}>
              <FaBars size={24} className="text-gray-600" />
            </div>
          </button>
        </div>
      </div>

      <SearchPanel isShow={showSearch} />

      {isMobileMenu && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden" onClick={closeMenu} />
      )}

      <nav
        aria-label="Mobile navigation"
        aria-hidden={!isMobileMenu}
        inert={!isMobileMenu}
        className={`fixed left-0 top-16 z-50 w-[85vw] max-w-[340px] rounded-r-2xl bg-white shadow-lg transition-transform duration-300 ease-in-out lg:hidden ${isMobileMenu ? 'translate-x-0' : '-translate-x-full pointer-events-none'}`}
      >
        <div className="flex items-center justify-between border-b p-4">
          <Link href={WEBSITE_HOME} onClick={() => { closeMenu(); playClickFeedback() }}>
            <Image src={logo} width={383} height={146} alt="Smilish" className="w-28 transition-transform duration-500 ease-out scale-105" />
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => { closeMenu(); playClickFeedback() }}
            className="rounded-full p-2 transition-transform duration-300 hover:scale-125 hover:rotate-[20deg] hover:bg-gray-100"
          >
            <FaTimes size={24} className="text-gray-600 transition-transform duration-300 rotate-0 scale-100" />
          </button>
        </div>

        <ul className="flex flex-col gap-4 p-6">
          <li className="font-medium text-gray-700 transition-transform duration-300 hover:translate-x-1 hover:scale-105 hover:text-primary">
            <Link href={WEBSITE_HOME} onClick={() => { closeMenu(); playClickFeedback() }}>Home</Link>
          </li>
          {rootCategories.map((rootCategory) => (
            <li key={rootCategory._id} className="font-medium text-gray-700">
              <Link href={`${WEBSITE_SHOP}?category=${encodeURIComponent(rootCategory.slug)}`}
                onClick={() => { closeMenu(); playClickFeedback() }}
                className="transition-transform duration-300 hover:translate-x-1 hover:text-primary">
                {rootCategory.name}
              </Link>
              {childCategories(rootCategory._id).length > 0 && (
                <ul className="mt-2 flex flex-col gap-2 border-l border-gray-200 pl-4">
                  {childCategories(rootCategory._id).map((category) => (
                    <li key={category._id} className="text-sm font-normal text-gray-600">
                      <Link href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
                        onClick={() => { closeMenu(); playClickFeedback() }}
                        className="hover:text-primary">
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li className="font-medium text-gray-700 transition-transform duration-300 hover:translate-x-1 hover:scale-105 hover:text-primary">
            <Link href="/about-us" onClick={() => { closeMenu(); playClickFeedback() }}>About</Link>
          </li>
        </ul>
      </nav>
    </header>
  )
}

export default Header
