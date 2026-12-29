
'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Heart,
  Sparkles,
  Star,
} from 'lucide-react'
import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import { isVideoMediaUrl } from '@/lib/media'
import { buildCategoryTree } from '@/lib/categoryTree'

function getProductImage(product) {
  const media = product?.media

  if (Array.isArray(media)) {
    const image = media.find((item) => {
      const url = typeof item === 'string' ? item : item?.secure_url
      return url && !isVideoMediaUrl(url)
    })

    if (typeof image === 'string') return image
    if (image?.secure_url) return image.secure_url
  }

  return product?.image?.secure_url || null
}

function getCategorySlug(category) {
  return String(category?.slug || category?.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function getCategoryImagePath(category, type = 'subcategory') {
  if (category?.image?.secure_url) return category.image.secure_url

  const slug = getCategorySlug(category)

  if (type === 'main') {
    // EDIT MEN CATEGORY PICTURE HERE:
    // public/assests/images/categories/men.jpg
    if (slug === 'men' || slug.startsWith('men-') || slug.startsWith('mens-')) {
      return '/assests/images/categories/men.jpg'
    }

    // EDIT WOMEN CATEGORY PICTURE HERE:
    // public/assests/images/categories/women.jpg
    if (slug === 'women' || slug.startsWith('women-') || slug.startsWith('womens-')) {
      return '/assests/images/categories/women.jpg'
    }

    return `/assests/images/categories/${slug}.jpg`
  }

  // EDIT SUBCATEGORY PICTURES HERE:
  return `/assests/images/subcategories/${slug}.jpg`
}

function collectSubcategories(categories = []) {
  return categories.flatMap((category) => [
    category,
    ...collectSubcategories(category.children || []),
  ])
}

function formatPrice(product) {
  const price =
    product?.salePrice ??
    product?.finalPrice ??
    product?.price ??
    product?.regularPrice ??
    product?.sellingPrice ??
    product?.basePrice

  const numericPrice = Number(price)

  if (!Number.isFinite(numericPrice)) return null

  return `Rs ${numericPrice.toLocaleString('en-PK')}`
}

function getProductHref(product) {
  return product?.slug ? `/product/${product.slug}` : WEBSITE_SHOP
}

function FreshFindsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-t-full rounded-b-2xl border border-[#ead9de] bg-white p-3 shadow-sm"
        >
          <div className="aspect-[0.78] rounded-t-full rounded-b-xl bg-[#E8E6EB]" />
          <div className="mx-auto mt-5 h-4 w-3/4 rounded bg-[#eee9eb]" />
          <div className="mx-auto mt-3 h-3 w-1/3 rounded bg-[#eee9eb]" />
        </div>
      ))}
    </div>
  )
}

function FreshFindsCard({ product, index, wishlisted, onWishlist }) {
  const image = getProductImage(product)
  const price = formatPrice(product)

  return (
    <article
      className={`group relative min-w-0 rounded-t-full rounded-b-[2rem] border border-[#d9c3ca] bg-transparent p-3 shadow-[0_8px_30px_rgba(35,25,30,0.06)] transition-all duration-500 hover:-translate-y-2 hover:border-[#ad6377] hover:shadow-[0_15px_45px_rgba(173,99,119,0.16)] sm:p-4 ${
        index % 2 === 0 ? 'lg:-translate-y-8' : 'lg:translate-y-8'
      }`}
    >
      <div className="relative">
        <Link
          href={getProductHref(product)}
          aria-label={`View ${product?.name || 'product'}`}
          className="block"
        >
          <div className="relative aspect-[0.78] overflow-hidden rounded-t-full rounded-b-[1.25rem] bg-transparent">
            {image ? (
              <Image
                src={image}
                alt={product?.name || 'Smilish product'}
                fill
                unoptimized
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 85vw"
                className="object-contain p-3 transition-transform duration-700 group-hover:scale-105 sm:p-5"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#77717d]">
                Image coming soon
              </div>
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={() => onWishlist(product._id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={wishlisted}
          className={`absolute right-3 top-4 z-10 flex size-10 items-center justify-center rounded-full border border-[#ad6377]/50 shadow-lg transition-all duration-300 ${
            wishlisted
              ? 'bg-[#ad6377] text-white'
              : 'bg-white/95 text-[#ad6377] hover:bg-[#ad6377] hover:text-white'
          }`}
        >
          <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        {price && (
          <span className="absolute -bottom-3 right-2 rotate-[-5deg] rounded-full bg-white px-4 py-2 text-xs font-bold text-[#17171b] shadow-xl sm:text-sm">
            {price}
          </span>
        )}
      </div>

      <Link
        href={getProductHref(product)}
        className="block px-2 pb-3 pt-7 text-center"
      >
        <h3 className="line-clamp-2 min-h-11 font-serif text-base font-medium text-[#252126] transition-colors group-hover:text-[#ad6377] sm:text-lg">
          {product?.name || 'Smilish Collection'}
        </h3>
        <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ad6377]">
          Discover more <ArrowRight size={12} />
        </span>
      </Link>
    </article>
  )
}

export default function HomeLanding() {
  const [homepage, setHomepage] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const heroRef = useRef(null)
  const categorySliderRef = useRef(null)
  const freshSliderRef = useRef(null)
  const autoSlideRef = useRef(null)

  const [scrollProgress, setScrollProgress] = useState(0)
  const [freshIndex, setFreshIndex] = useState(0)
  const [wishlisted, setWishlisted] = useState([])
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    let active = true

    axios.get('/api/homepage')
      .then(({ data }) => {
        if (!data.success) {
          throw new Error(data.message || 'Homepage could not be loaded.')
        }

        if (active) setHomepage(data.data)
      })
      .catch((fetchError) => {
        if (active) {
          setError(fetchError.message || 'Homepage could not be loaded.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let ticking = false

    const updateScroll = () => {
      if (ticking) return

      ticking = true

      window.requestAnimationFrame(() => {
        if (heroRef.current) {
          const rect = heroRef.current.getBoundingClientRect()
          const distance = Math.max(1, heroRef.current.offsetHeight * 0.8)
          setScrollProgress(Math.min(1, Math.max(0, -rect.top / distance)))
        }

        ticking = false
      })
    }

    window.addEventListener('scroll', updateScroll, { passive: true })
    updateScroll()

    return () => window.removeEventListener('scroll', updateScroll)
  }, [])

  const settings = homepage?.settings
  const managedCategoryImages = [
    ...(settings?.categoryImageOverrides || []),
    ...(settings?.subcategoryImageOverrides || []),
  ]
  const subcategoryImages = new Map(managedCategoryImages
    .map((item) => {
      const categoryId = item.category?._id || item.category
      return [String(categoryId), item.media]
    })
    .filter(([, media]) => media?.secure_url))
  const categoriesWithManagedImages = (homepage?.categories || []).map((category) => ({
    ...category,
    image: subcategoryImages.get(String(category._id)) || category.image,
  }))
  const allRootCategories = buildCategoryTree(categoriesWithManagedImages)
  const rootsById = new Map(allRootCategories.map((category) => [String(category._id), category]))
  const rootCategories = settings?.useFeaturedCategories
    ? (settings.featuredCategoryIds || []).map((id) => rootsById.get(String(id))).filter(Boolean)
    : allRootCategories

  const allSubcategories = collectSubcategories(
    allRootCategories.flatMap((category) => category.children || [])
  )
  const subcategoriesById = new Map(allSubcategories.map((category) => [String(category._id), category]))
  const subCategories = settings?.useFeaturedSubcategories
    ? (settings.featuredSubcategoryIds || []).map((id) => subcategoriesById.get(String(id))).filter(Boolean)
    : collectSubcategories(
    rootCategories.flatMap((category) => category.children || [])
  )

  const defaultBannerImages = [
    '/assests/images/banners/banner-1.jpg',
    '/assests/images/banners/banner-2.jpg',
    '/assests/images/banners/banner-3.jpg',
    '/assests/images/banners/banner-4.jpg',
    '/assests/images/banners/banner-5.jpg',
    '/assests/images/banners/banner-6.jpg',
  ]
  const managedBannerMedia = (settings?.bannerMedia || []).filter((media) => media?.secure_url)
  const bannerSlots = managedBannerMedia.length
    ? managedBannerMedia.map((media, index) => ({
      _id: media._id || `managed-banner-${index}`,
      name: media.alt || 'Smilish collection',
      media: [media.secure_url],
    }))
    : defaultBannerImages.map((image, index) => ({
      _id: `banner-${index}`,
      name: 'Smilish collection',
      media: [image],
    }))
  const marqueeMessages = [
    settings?.marqueeText,
    settings?.freeDeliveryEnabled
      ? `Free delivery on orders Rs. ${Number(settings.freeDeliveryThreshold || 2000).toLocaleString('en-PK')} and above`
      : '',
  ].filter(Boolean)
  const marqueeHrefs = settings?.marqueeHrefs?.length
    ? settings.marqueeHrefs
    : [settings?.marqueeHref || WEBSITE_SHOP]
  const marqueeLinkCount = Math.max(marqueeMessages.length, marqueeHrefs.length)

  const products = homepage?.products || []

  const scrollCategories = (direction) => {
    categorySliderRef.current?.scrollBy({
      left: direction * 320,
      behavior: 'smooth',
    })
  }

  const scrollFreshFinds = (direction) => {
    const slider = freshSliderRef.current
    if (!slider) return

    const card = slider.querySelector('[data-fresh-card]')
    if (!card) return

    const gap = 20
    const distance = card.getBoundingClientRect().width + gap

    slider.scrollBy({
      left: direction * distance,
      behavior: 'smooth',
    })

    setFreshIndex((current) => {
      if (!products.length) return 0
      return (current + direction + products.length) % products.length
    })
  }

  const toggleWishlist = (productId) => {
    setWishlisted((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    )
  }

  useEffect(() => {
    if (isPaused || products.length < 2) return

    autoSlideRef.current = window.setInterval(() => {
      scrollFreshFinds(1)
    }, 4500)

    return () => window.clearInterval(autoSlideRef.current)
  }, [isPaused, products.length])

  const coupleScale = 1 - scrollProgress * 0.38
  const coupleOpacity = 1 - scrollProgress * 0.85
  const renderCustomSections = (placement) => settings?.customSections
    ?.filter((section) => section.enabled && (section.placement || 'after-hero') === placement)
    ?.map((section) => {
      const imageUrl = section.imageMedia?.secure_url
      const centered = section.layout === 'centered'
      const imageOnLeft = section.layout === 'image-left'
      const imagePositionClass = {
        top: 'object-top',
        center: 'object-center',
        bottom: 'object-bottom',
      }[section.imagePosition] || 'object-center'
      const content = (
        <div className={`flex flex-col justify-center ${centered ? 'mx-auto max-w-3xl items-center text-center' : 'items-start'}`}>
          {section.eyebrow && <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a75e70]">{section.eyebrow}</p>}
          <h2 className="text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#292326] sm:text-4xl lg:text-5xl">{section.title}</h2>
          {section.description && <p className={`mt-5 whitespace-pre-line text-sm leading-7 text-[#76676c] sm:text-base sm:leading-8 ${centered ? 'max-w-2xl' : 'max-w-xl'}`}>{section.description}</p>}
          {section.buttonLabel && (
            <Link href={section.buttonHref || WEBSITE_SHOP} className="mt-7 inline-flex items-center gap-4 rounded-full bg-[#a75e70] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#914d60]">
              {section.buttonLabel}<ArrowRight size={16} />
            </Link>
          )}
        </div>
      )

      return (
        <section key={section.id} className="px-4 py-10 sm:px-7 sm:py-14 lg:px-12 lg:py-16">
          <div className={`mx-auto max-w-[1440px] overflow-hidden rounded-[26px] border border-[#eee5e0] bg-[#fbf7f2] sm:rounded-[34px] ${centered ? 'p-6 sm:p-10 lg:p-14' : 'grid gap-7 p-5 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-12 lg:p-12'}`}>
            {centered ? (
              <>
                {imageUrl && <div className="relative mx-auto mb-8 aspect-[16/7] w-full max-w-5xl overflow-hidden rounded-2xl bg-[#eee5e0] sm:mb-10 sm:rounded-3xl"><Image src={imageUrl} alt={section.imageMedia?.alt || section.title} fill unoptimized sizes="(min-width: 1024px) 1000px, 90vw" className={`object-cover ${imagePositionClass}`} /></div>}
                {content}
              </>
            ) : (
              <>
                {imageUrl && <div className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#eee5e0] sm:rounded-3xl ${imageOnLeft ? 'order-1 lg:order-1' : 'order-2 lg:order-2'}`}><Image src={imageUrl} alt={section.imageMedia?.alt || section.title} fill unoptimized sizes="(min-width: 1024px) 600px, 90vw" className={`object-cover ${imagePositionClass}`} /></div>}
                <div className={`${imageOnLeft ? 'order-2 lg:order-2' : 'order-1 lg:order-1'} ${imageUrl ? '' : 'lg:col-span-2'}`}>{content}</div>
              </>
            )}
          </div>
        </section>
      )
    })

  return (
    <div className="overflow-hidden bg-[#faf9f6] text-[#20211f]">
      {settings?.marqueeEnabled && marqueeMessages.length > 0 && (
        <div className="overflow-hidden bg-[#a75e70] py-2.5 text-white">
          <div className="overflow-hidden">
            <div className="homepage-marquee-track flex w-max items-center gap-12 whitespace-nowrap text-xs font-semibold tracking-wide sm:text-sm" style={{ '--homepage-marquee-duration': `${Math.max(15, Math.min(120, Number(settings?.marqueeDurationSeconds) || 45))}s` }}>
              {[0, 1, 2, 3].map((copy) => (
                <span key={copy} aria-hidden={copy > 0} className="flex items-center gap-12">
                  {Array.from({ length: marqueeLinkCount }, (_, index) => (
                    <Link
                      key={`${copy}-${index}`}
                      href={marqueeHrefs[index % marqueeHrefs.length]}
                      className="inline-flex items-center gap-12"
                    >
                      {marqueeMessages[index % marqueeMessages.length]}<span aria-hidden="true">✦</span>
                    </Link>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {settings?.showHero !== false && (
      <section className="px-3 pb-10 pt-4 sm:px-6 sm:pb-14 lg:px-10 lg:pt-7">
        <div
          ref={heroRef}
          className={`relative isolate mx-auto min-h-[650px] max-w-[1500px] overflow-hidden rounded-[30px] border border-white/80 bg-gradient-to-br from-[#fff9f7] via-[#f9edf0] to-[#f1e7e9] shadow-[0_25px_80px_rgba(119,73,87,0.10)] sm:min-h-[700px] sm:rounded-[42px]`}
        >
          <div className="pointer-events-none absolute -left-24 top-16 size-80 rounded-full bg-[#edcbd4]/45 blur-[90px]" />
          <div className="pointer-events-none absolute -right-16 bottom-0 size-[450px] rounded-full bg-[#e6c6cf]/50 blur-[110px]" />
          <div className="pointer-events-none absolute left-[38%] top-[-120px] size-72 rounded-full border border-white/50 bg-white/20 blur-2xl" />

          <div className={`relative z-10 grid min-h-[650px] grid-cols-1 items-center gap-7 px-5 py-10 sm:min-h-[700px] sm:px-9 ${settings?.showBannerStrip === false ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.95fr)]' : 'lg:grid-cols-[190px_minmax(0,1fr)_minmax(340px,0.95fr)]'} lg:gap-8 lg:px-10 lg:py-12`}>

            {settings?.showBannerStrip !== false && <div className="relative order-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:order-1 lg:flex lg:h-[540px] lg:flex-col lg:overflow-hidden lg:rounded-[24px]">
              <div className="pointer-events-none absolute inset-x-0 top-0 z-20 hidden h-10 bg-gradient-to-b from-[#f9eff1] to-transparent lg:block" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden h-10 bg-gradient-to-t from-[#f6eaed] to-transparent lg:block" />

              <div className="contents lg:flex lg:w-full lg:flex-col lg:gap-4 lg:animate-[smilishBannerMove_24s_linear_infinite]">
                {bannerSlots.map((product, index) => (
                  <div
                    key={`${product._id}-${index}`}
                    className="group relative aspect-[16/9] min-w-0 overflow-hidden rounded-2xl border border-white/80 bg-white/45 shadow-[0_8px_25px_rgba(95,65,72,0.10)] backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:shadow-xl lg:w-full lg:shrink-0"
                  >
                    <Link href={WEBSITE_SHOP} className="absolute inset-0" aria-label="Explore Smilish collection">
                      <Image
                        src={getProductImage(product)}
                        alt={product.name}
                        fill
                        unoptimized
                        sizes="(min-width: 1024px) 190px, 45vw"
                        className="object-cover object-top transition duration-700 group-hover:scale-[1.04]"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent opacity-70" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>}

            <div className="relative z-20 order-1 flex flex-col items-start justify-center lg:order-2 lg:pl-3">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/50 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a75e70] shadow-sm backdrop-blur-xl sm:text-xs">
                <Sparkles size={14} />
                {settings?.eyebrow || 'Style for every side of you'}
              </span>

              <h1 className="max-w-xl text-[42px] font-semibold leading-[1.04] tracking-[-0.055em] text-[#292326] sm:text-6xl lg:text-[clamp(3.5rem,5vw,5.6rem)]">
                {settings?.headline || 'Your style. Your story. Your Smilish.'}
              </h1>

              <p className="mt-5 max-w-md text-sm leading-7 text-[#76676c] sm:text-base">
                {settings?.description || 'Discover everyday favourites, thoughtful details and styles made for everyone.'}
              </p>

              <Link
                href={settings?.buttonHref || WEBSITE_SHOP}
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#a75e70] px-7 py-4 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(167,94,112,0.25)] transition duration-300 hover:-translate-y-1 hover:bg-[#914d60]"
              >
                {settings?.buttonLabel || 'Explore the collection'}
                <ArrowRight size={17} />
              </Link>

              <div className="mt-9 flex items-center gap-3 text-xs font-medium tracking-wide text-[#9a858c]">
                <span className="h-px w-9 bg-[#c89aa7]" />
                {settings?.heroFooterText || 'MADE FOR EVERYDAY MOMENTS'}
              </div>
            </div>

            <div
              className="pointer-events-none relative order-3 mx-auto flex h-[330px] w-full max-w-[430px] items-end justify-center sm:h-[430px] lg:h-[590px] lg:max-w-none"
              style={{
                transform: `scale(${coupleScale})`,
                opacity: coupleOpacity,
                transition: 'opacity 80ms linear',
                transformOrigin: 'center bottom',
                willChange: 'transform, opacity',
              }}
            >
              {/* EDIT PICTURE 1 HERE:
                  public/assests/images/smilish-hero-couple.png
              */}
              <Image
                src={settings?.heroMedia?.secure_url || '/assests/images/smilish-hero-couple.png'}
                alt={settings?.heroMedia?.alt || 'Smilish fashion models'}
                width={760}
                height={1000}
                priority
                unoptimized
                className="relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_25px_30px_rgba(78,48,57,0.16)]"
              />
              <div className="absolute bottom-8 left-1/2 h-16 w-[75%] -translate-x-1/2 rounded-full bg-[#bd8b9a]/20 blur-2xl" />
            </div>
          </div>

          <div className="pointer-events-none absolute right-7 top-7 hidden rounded-2xl border border-white/70 bg-white/30 px-5 py-3 text-[10px] font-semibold tracking-[0.18em] text-[#9a6c79] shadow-lg backdrop-blur-xl sm:block">
            {settings?.heroCornerText || 'STYLE WITHOUT LIMITS'}
          </div>
          <div className="pointer-events-none absolute bottom-6 right-8 hidden size-24 rounded-full border border-white/70 bg-white/20 backdrop-blur-xl lg:block" />
        </div>
      </section>
      )}

      {renderCustomSections('after-hero')}

      {/* SHOP BY CATEGORY */}
      {settings?.showCategorySection !== false && (
      <section className="relative overflow-hidden bg-[#fbf4f0] py-12 sm:py-16 lg:py-20">
        <div className="pointer-events-none absolute -left-20 top-1/3 size-52 rounded-full bg-[#f1d9d5]/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 size-64 rounded-full bg-[#edc9ce]/40 blur-3xl" />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12">
          <div className="mb-9 sm:mb-12 lg:mb-14">
            <h2 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-[#25221f] sm:text-5xl lg:text-6xl">
              {settings?.categoryHeading || 'Shop by Category'}
              <span className="ml-2 inline-block text-3xl text-[#ad6377] sm:text-4xl">♡</span>
            </h2>
          </div>

          {rootCategories.length > 0 ? (
            <div className="mx-auto grid max-w-[1050px] grid-cols-1 gap-9 sm:grid-cols-2 sm:gap-10 lg:gap-16">
              {rootCategories.map((category) => {
                const imageUrl = getCategoryImagePath(category, 'main')

                return (
                  <Link
                    key={category._id}
                    href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
                    aria-label={`Shop ${category.name}`}
                    className="group relative mx-auto block w-full max-w-[420px] pt-3"
                  >
                    <div className="relative aspect-[0.88] overflow-hidden rounded-t-[48%] rounded-b-[2rem] border border-[#d9b6b3]/70 bg-[#eadbd4] shadow-sm transition duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl">
                      <Image
                        src={imageUrl}
                        alt={category.image?.alt || category.name}
                        fill
                        unoptimized
                        sizes="(min-width: 1024px) 420px, (min-width: 640px) 45vw, 90vw"
                        className="object-contain object-center transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
                    </div>

                    <span className="absolute bottom-8 right-[-5px] z-10 flex items-center gap-3 rounded-xl border border-white/80 bg-white/90 px-5 py-3 font-serif text-xl font-semibold text-[#292421] shadow-lg backdrop-blur-md transition duration-300 group-hover:bg-[#ad6377] group-hover:text-white sm:bottom-10 sm:px-6 sm:py-3.5 sm:text-2xl">
                      <span className="max-w-[180px] truncate">{category.name}</span>
                      <ArrowRight size={19} />
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-gray-500">No categories available.</p>
          )}

          {subCategories.length > 0 && (
            <div className="mt-14 sm:mt-20 lg:mt-24">
              <div className="mb-6 flex items-center justify-between gap-4 sm:mb-8">
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ad6377] sm:text-xs">
                    {settings?.categoryEyebrow || 'Explore more'}
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-[#292421] sm:text-3xl lg:text-4xl">
                    {settings?.categorySubheading || 'Browse by Category'}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" aria-label="Scroll categories left" onClick={() => scrollCategories(-1)} className="flex size-9 items-center justify-center rounded-full border border-[#c99da1] text-[#754452] transition duration-300 hover:bg-[#ad6377] hover:text-white sm:size-11">
                    <ArrowLeft size={18} />
                  </button>
                  <button type="button" aria-label="Scroll categories right" onClick={() => scrollCategories(1)} className="flex size-9 items-center justify-center rounded-full border border-[#c99da1] text-[#754452] transition duration-300 hover:bg-[#ad6377] hover:text-white sm:size-11">
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>

              <div
                ref={categorySliderRef}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-5"
              >
                {subCategories.map((category) => {
                  const imageUrl = getCategoryImagePath(category, 'subcategory')

                  return (
                    <Link
                      key={category._id}
                      href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
                      aria-label={`Shop ${category.name}`}
                      className="group w-[155px] shrink-0 snap-start overflow-hidden rounded-[1.5rem] border border-white/90 bg-white/80 shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:w-[190px] lg:w-[205px]"
                    >
                      <div className="relative aspect-[1.05] overflow-hidden bg-[#eadbd4]">
                        <Image
                          src={imageUrl}
                          alt={category.image?.alt || category.name}
                          fill
                          unoptimized
                          sizes="205px"
                          className="object-cover object-top transition duration-500 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex min-h-[58px] items-center justify-between gap-2 px-3 py-3 sm:px-4">
                        <span className="truncate font-serif text-base font-semibold text-[#292421] sm:text-lg">
                          {category.name}
                        </span>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fbf0ed] text-[#754452] transition duration-300 group-hover:bg-[#ad6377] group-hover:text-white">
                          <ArrowRight size={16} />
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>

              <p className="mt-1 text-center text-[10px] text-[#9a7779] sm:hidden">
                Swipe to explore more categories →
              </p>
            </div>
          )}

          <div className="mt-8 flex justify-center sm:mt-10">
            <Link
              href={WEBSITE_SHOP}
              className="inline-flex items-center gap-3 rounded-full border border-[#c99da1] px-6 py-3 text-sm font-medium text-[#754452] transition duration-300 hover:bg-[#ad6377] hover:text-white"
            >
              {settings?.categoryLinkLabel || 'Explore All Categories'} <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      )}

      {renderCustomSections('after-categories')}

      {/* FRESH FINDS - WHITE EDITORIAL LOOKBOOK */}
      {settings?.showFreshFinds !== false && (
      <section className="relative isolate overflow-hidden bg-white py-16 text-[#20211f] sm:py-20 lg:py-28">

        {/* Botanical corner decorations */}
        <div className="pointer-events-none absolute -left-20 -top-16 select-none rotate-[-35deg] font-serif text-[230px] leading-none text-[#ad6377]/[0.09]">
          ❧
        </div>
        <div className="pointer-events-none absolute -bottom-24 -right-16 select-none rotate-[145deg] font-serif text-[260px] leading-none text-[#ad6377]/[0.09]">
          ❧
        </div>

        {/* SMILISH watermark - behind the arched product cards */}
        <div className="pointer-events-none absolute inset-x-0 top-[32%] z-0 flex select-none justify-center overflow-hidden">
          <span className="whitespace-nowrap font-serif text-[clamp(5rem,17vw,15rem)] font-bold leading-none tracking-[0.14em] text-[#17171b]/[0.10]">
            SMILISH
          </span>
        </div>

        {/* Decorative sparkles */}
        <div className="pointer-events-none absolute left-[12%] top-[20%] text-[#ad6377]/60">
          <Sparkles size={16} />
        </div>
        <div className="pointer-events-none absolute right-[14%] top-[28%] text-[#ad6377]/50">
          <Star size={12} />
        </div>
        <div className="pointer-events-none absolute bottom-[18%] left-[22%] text-[#ad6377]/50">
          <Sparkles size={13} />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-7 lg:px-10">

          {/* Centered heading */}
          <div className="mb-12 text-center sm:mb-16">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#ad6377] sm:text-xs">
              {settings?.freshFindsEyebrow || 'Picked for you'}
            </p>

            <div className="flex items-center justify-center gap-3 sm:gap-6">
              <span className="flex items-center gap-1 text-[#ad6377]">
                <span className="h-px w-7 bg-[#ad6377]/70 sm:w-14" />
                <span className="text-[9px]">◆</span>
              </span>

              <h2 className="font-serif text-4xl font-medium tracking-tight text-[#17171b] sm:text-6xl lg:text-7xl">
                {settings?.freshFindsHeading || 'Fresh Finds'}
              </h2>

              <span className="flex items-center gap-1 text-[#ad6377]">
                <span className="text-[9px]">◆</span>
                <span className="h-px w-7 bg-[#ad6377]/70 sm:w-14" />
              </span>
            </div>

            <p className="mt-5 text-xs tracking-wide text-[#81777b] sm:text-sm">
              {settings?.freshFindsDescription || 'New favourites, waiting to become yours.'}
            </p>
          </div>

          {loading ? (
            <FreshFindsSkeleton />
          ) : error ? (
            <div
              role="status"
              className="rounded-2xl border border-[#ead9de] bg-[#fffafb] px-5 py-12 text-center text-sm text-[#8b596b]"
            >
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-[#ead9de] bg-[#fffafb] px-5 py-12 text-center">
              <Sparkles className="mx-auto mb-4 text-[#ad6377]" size={25} />
              <p className="font-serif text-xl text-[#292421]">
                Fresh arrivals are on their way.
              </p>
              <p className="mt-2 text-sm text-[#81777b]">
                Come back soon to discover something new.
              </p>
            </div>
          ) : (
            <>
              <div
                ref={freshSliderRef}
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={() => setIsPaused(true)}
                onTouchEnd={() => setIsPaused(false)}
                onScroll={() => {
                  const slider = freshSliderRef.current
                  if (!slider) return

                  const card = slider.querySelector('[data-fresh-card]')
                  if (!card) return

                  const distance = card.getBoundingClientRect().width + 20
                  setFreshIndex(Math.round(slider.scrollLeft / distance))
                }}
                className="flex snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-visible px-1 pb-12 pt-9 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6 lg:overflow-x-auto lg:pb-16 lg:pt-12"
              >
                {products.map((product, index) => (
                  <div
                    key={product._id}
                    data-fresh-card
                    className="w-[78%] shrink-0 snap-center sm:w-[46%] lg:w-[calc((100%-72px)/4)]"
                  >
                    <FreshFindsCard
                      product={product}
                      index={index}
                      wishlisted={wishlisted.includes(product._id)}
                      onWishlist={toggleWishlist}
                    />
                  </div>
                ))}
              </div>

              {/* Slider controls */}
              <div className="mx-auto mt-3 flex max-w-md flex-col items-center gap-5">
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    aria-label="Previous products"
                    onClick={() => scrollFreshFinds(-1)}
                    className="flex size-11 items-center justify-center rounded-full border border-[#c99da1] text-[#ad6377] transition hover:border-[#ad6377] hover:bg-[#ad6377] hover:text-white"
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <span className="min-w-14 text-center font-serif text-sm tracking-widest text-[#ad6377]">
                    {String(Math.min(freshIndex + 1, products.length)).padStart(2, '0')}
                    <span className="mx-1 text-[#c8b8bd]">/</span>
                    {String(products.length).padStart(2, '0')}
                  </span>

                  <button
                    type="button"
                    aria-label="Next products"
                    onClick={() => scrollFreshFinds(1)}
                    className="flex size-11 items-center justify-center rounded-full border border-[#c99da1] text-[#ad6377] transition hover:border-[#ad6377] hover:bg-[#ad6377] hover:text-white"
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>

                <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#eee5e8]">
                  <div
                    className="h-full rounded-full bg-[#ad6377] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, ((freshIndex + 1) / products.length) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </>
          )}

          <div className="mt-12 flex justify-center sm:mt-16">
            <Link
              href={WEBSITE_SHOP}
              className="group inline-flex items-center gap-3 rounded-full border border-[#ad6377]/60 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#292421] transition duration-300 hover:border-[#ad6377] hover:bg-[#ad6377] hover:text-white"
            >
              {settings?.freshFindsLinkLabel || 'Explore all styles'}
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>
      )}

      {renderCustomSections('after-fresh-finds')}

      {/* BRAND BENEFITS */}
      {settings?.showBenefits !== false && (
      <section className="mx-auto grid max-w-[1440px] gap-5 px-4 py-12 sm:grid-cols-3 sm:px-7 sm:py-16 lg:px-12">
        {(settings?.benefits?.length === 3 ? settings.benefits : [
          { title: 'Made to feel good', text: 'Styles you will reach for, season after season.' },
          { title: 'Easy, thoughtful shopping', text: 'A smoother experience from first look to checkout.' },
          { title: 'Save what you love', text: 'Keep your wishlist close and come back anytime.' },
        ]).map(({ title, text }, index) => {
          const Icon = [Sparkles, BadgeCheck, Heart][index]
          return (
          <div
            key={`${title}-${index}`}
            className="flex gap-4 rounded-2xl bg-[#f1eee8] p-5 sm:flex-col sm:p-6"
          >
            <Icon className="mt-0.5 shrink-0 text-[#a75e70]" size={21} />
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-600">{text}</p>
            </div>
          </div>
          )
        })}
      </section>
      )}

      {renderCustomSections('after-benefits')}

      {/* HERO BANNER ANIMATION */}
      <style jsx global>{`
        @keyframes homepageMarquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        .homepage-marquee-track {
          animation: homepageMarquee var(--homepage-marquee-duration, 45s) linear infinite;
        }

        .homepage-marquee-track:hover {
          animation-play-state: paused;
        }

        @media (prefers-reduced-motion: reduce) {
          .homepage-marquee-track {
            animation: none;
          }
        }

        @keyframes smilishBannerMove {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(-35%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .lg\\:animate-\\[smilishBannerMove_24s_linear_infinite\\] {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  )
}
