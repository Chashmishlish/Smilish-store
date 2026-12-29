'use client'

import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import ButtonLoading from '@/components/Application/ButtonLoading'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import MediaModel from '@/components/Application/Admin/MediaModel'
import { showToast } from '@/lib/showToast'
import { ADMIN_DASHBOARD } from '@/routes/AdminPanelRoutes'

const initialSettings = {
  eyebrow: 'The new season is here',
  headline: 'Find your kind of everyday.',
  description: 'Thoughtful fits, feel-good essentials, and the little details that make an outfit yours.',
  buttonLabel: 'Explore the collection',
  buttonHref: '/shop',
  marqueeEnabled: false,
  marqueeText: 'New season styles, made for every day.',
  marqueeHref: '/shop',
  marqueeHrefs: ['/shop'],
  marqueeDurationSeconds: 45,
  freeDeliveryEnabled: false,
  freeDeliveryThreshold: 2000,
  heroCornerText: 'STYLE WITHOUT LIMITS',
  heroFooterText: 'MADE FOR EVERYDAY MOMENTS',
  showHero: true,
  showBannerStrip: true,
  bannerMedia: [],
  showCategorySection: true,
  categoryHeading: 'Shop by Category',
  categoryEyebrow: 'Explore more',
  categorySubheading: 'Browse by Category',
  categoryLinkLabel: 'Explore All Categories',
  useFeaturedCategories: false,
  featuredCategoryIds: [],
  useFeaturedSubcategories: false,
  featuredSubcategoryIds: [],
  showFreshFinds: true,
  freshFindsEyebrow: 'Picked for you',
  freshFindsHeading: 'Fresh Finds',
  freshFindsDescription: 'New favourites, waiting to become yours.',
  freshFindsLinkLabel: 'Explore all styles',
  useFeaturedProducts: false,
  featuredProductIds: [],
  showBenefits: true,
  customSections: [],
  benefits: [
    { title: 'Made to feel good', text: 'Styles you will reach for, season after season.' },
    { title: 'Easy, thoughtful shopping', text: 'A smoother experience from first look to checkout.' },
    { title: 'Save what you love', text: 'Keep your wishlist close and come back anytime.' },
  ],
  showNewsletter: true,
  newsletterHeadline: 'A little more lovely in your inbox.',
  newsletterDescription: 'Stay connected with all things lovely from Smilish.',
  showFooter: true,
  showFooterWatermark: true,
  footerWatermarkText: 'SMILISH',
  footerBrandDescription: 'Shop smart, live better — only at Smilish.',
  footerEmail: 'salishkhannn@gmail.com',
  footerPhone: '+923339257761',
  footerWhatsapp: '+923350336737',
  footerLocation: 'Karachi, Pakistan',
  footerLocationUrl: 'https://www.google.com/maps/search/?api=1&query=Karachi%2C%20Pakistan',
  footerExploreHeading: 'Explore',
  footerQuickLinks: [
    { label: 'Home', href: '/' }, { label: 'Shop All', href: '/shop' },
    { label: 'About Us', href: '/about-us' }, { label: 'Contact', href: '/#contact' },
  ],
  footerCategoriesHeading: 'Categories',
  footerCareHeading: 'Customer Care',
  footerHelpLinks: [
    { label: 'FAQ', href: '/faq' },
    { label: 'Shipping Information', href: '/shipping-information' },
    { label: 'Returns & Refunds', href: '/returns-refunds' },
    { label: 'Privacy Policy', href: '/privacy-policy' },
  ],
  footerContactHeading: 'Say Hello',
  footerCopyrightText: 'Smilish. All Rights Reserved.',
  footerPaymentText: 'Cash on Delivery Available',
  footerBackToTopLabel: 'Back to top',
  invoiceFooterThankYou: 'Thank you for shopping with Smilish!',
  invoiceFooterWebsiteLabel: 'Visit us online',
  invoiceFooterWebsiteHref: '/',
}

function ToggleField({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-1 size-4 accent-primary" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="mt-1 block text-xs text-muted-foreground">{description}</span>}
      </span>
    </label>
  )
}

export default function HomepageAdmin() {
  const [settings, setSettings] = useState(initialSettings)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [categoryImageOverrides, setCategoryImageOverrides] = useState([])
  const [subcategoryImageOverrides, setSubcategoryImageOverrides] = useState([])
  const [selectedHeroMedia, setSelectedHeroMedia] = useState([])
  const [selectedFooterLogo, setSelectedFooterLogo] = useState([])
  const [selectedBannerMedia, setSelectedBannerMedia] = useState([])
  const [mediaTarget, setMediaTarget] = useState('hero')
  const [mediaCategoryId, setMediaCategoryId] = useState('')
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      axios.get('/api/homepage'),
      axios.get('/api/product?start=0&size=1000&deleteType=SD'),
    ])
      .then(([{ data: homepageResponse }, { data: productResponse }]) => {
        if (!homepageResponse.success) throw new Error(homepageResponse.message || 'Homepage settings could not be loaded.')
        if (!productResponse.success) throw new Error(productResponse.message || 'Product options could not be loaded.')
        if (!active) return

        const saved = homepageResponse.data.settings
        const availableCategories = homepageResponse.data.categories || []
        const availableRootCategoryIds = new Set(availableCategories
          .filter((category) => !category.parentCategory)
          .map((category) => String(category._id)))
        const availableSubcategoryIds = new Set(availableCategories
          .filter((category) => category.parentCategory)
          .map((category) => String(category._id)))
        setCategories(availableCategories)
        setProducts((productResponse.data || []).filter((product) => !product.status || product.status === 'published'))

        if (saved) {
          const {
            heroMedia,
            footerLogo,
            bannerMedia,
            categoryImageOverrides: savedCategoryImageOverrides,
            subcategoryImageOverrides: savedSubcategoryImageOverrides,
            ...savedContent
          } = saved
          setSettings({
            ...initialSettings,
            ...savedContent,
            featuredCategoryIds: (saved.featuredCategoryIds || []).map(String),
            featuredSubcategoryIds: (saved.featuredSubcategoryIds || []).map(String),
            featuredProductIds: (saved.featuredProductIds || []).map(String),
            marqueeHrefs: saved.marqueeHrefs?.length
              ? saved.marqueeHrefs
              : [saved.marqueeHref || '/shop'],
            marqueeDurationSeconds: Number(saved.marqueeDurationSeconds) || initialSettings.marqueeDurationSeconds,
            footerQuickLinks: Array.isArray(saved.footerQuickLinks) ? saved.footerQuickLinks.filter((item) => item && typeof item.label === 'string' && typeof item.href === 'string') : initialSettings.footerQuickLinks,
            footerHelpLinks: Array.isArray(saved.footerHelpLinks)
              ? saved.footerHelpLinks.filter((item) => item && typeof item.label === 'string' && typeof item.href === 'string').map((item) => {
                  const hrefByLabel = {
                    faq: '/faq',
                    'shipping information': '/shipping-information',
                    'returns & refunds': '/returns-refunds',
                    'privacy policy': '/privacy-policy',
                  }
                  return { ...item, href: hrefByLabel[item.label.trim().toLowerCase()] || item.href }
                })
              : initialSettings.footerHelpLinks,
            benefits: saved.benefits?.length === 3 ? saved.benefits : initialSettings.benefits,
            customSections: (saved.customSections || []).map((section) => ({
              ...section,
              placement: section.placement || 'after-hero',
              imagePosition: section.imagePosition || 'center',
              imageMedia: section.imageMedia?._id
                ? { _id: String(section.imageMedia._id), url: section.imageMedia.secure_url }
                : null,
            })),
          })
          setCategoryImageOverrides((savedCategoryImageOverrides || [])
            .filter((item) => {
              const categoryId = String(item.category?._id || item.category)
              return availableRootCategoryIds.has(categoryId) && item.media?._id && item.media?.secure_url
            })
            .map((item) => ({
              categoryId: String(item.category?._id || item.category),
              mediaId: String(item.media._id),
              url: item.media.secure_url,
            })))
          setSubcategoryImageOverrides((savedSubcategoryImageOverrides || [])
            .filter((item) => {
              const categoryId = String(item.category?._id || item.category)
              return availableSubcategoryIds.has(categoryId) && item.media?._id && item.media?.secure_url
            })
            .map((item) => ({
              categoryId: String(item.category?._id || item.category),
              mediaId: String(item.media._id),
              url: item.media.secure_url,
            })))
          if (heroMedia?._id && heroMedia?.secure_url) {
            setSelectedHeroMedia([{ _id: String(heroMedia._id), url: heroMedia.secure_url }])
          }
          if (footerLogo?._id && footerLogo?.secure_url) {
            setSelectedFooterLogo([{ _id: String(footerLogo._id), url: footerLogo.secure_url }])
          }
          setSelectedBannerMedia((bannerMedia || [])
            .filter((media) => media?._id && media?.secure_url)
            .map((media) => ({ _id: String(media._id), url: media.secure_url })))
        }
      })
      .catch((error) => {
        if (active) {
          const message = error.response?.data?.message || error.message || 'Homepage settings could not be loaded.'
          setLoadError(message)
          showToast('error', message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const updateField = (event) => {
    setSettings((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const updateToggle = (name, value) => {
    setSettings((current) => ({ ...current, [name]: value }))
  }

  const updateFooterLink = (field, index, key, value) => {
    setSettings((current) => ({
      ...current,
      [field]: current[field].map((link, linkIndex) => linkIndex === index ? { ...link, [key]: value } : link),
    }))
  }

  const addFooterLink = (field) => {
    setSettings((current) => current[field].length >= 12
      ? current
      : { ...current, [field]: [...current[field], { label: '', href: '/' }] })
  }

  const removeFooterLink = (field, index) => {
    setSettings((current) => ({ ...current, [field]: current[field].filter((_, linkIndex) => linkIndex !== index) }))
  }

  const updateBenefit = (index, key, value) => {
    setSettings((current) => ({
      ...current,
      benefits: current.benefits.map((benefit, benefitIndex) =>
        benefitIndex === index ? { ...benefit, [key]: value } : benefit
      ),
    }))
  }

  const toggleSelection = (field, id) => {
    setSettings((current) => {
      const selected = current[field]
      return {
        ...current,
        [field]: selected.includes(id)
          ? selected.filter((item) => item !== id)
          : [...selected, id],
      }
    })
  }

  const moveSelection = (field, index, direction) => {
    setSettings((current) => {
      const next = [...current[field]]
      const destination = index + direction
      if (destination < 0 || destination >= next.length) return current
      ;[next[index], next[destination]] = [next[destination], next[index]]
      return { ...current, [field]: next }
    })
  }

  const rootCategories = useMemo(() => categories.filter((category) => !category.parentCategory), [categories])
  const subcategories = useMemo(() => categories.filter((category) => category.parentCategory), [categories])
  const marqueePathOptions = useMemo(() => {
    const options = [
      { label: 'Homepage', href: '/' },
      { label: 'Shop', href: '/shop' },
      { label: 'Cart', href: '/cart' },
      { label: 'Checkout', href: '/checkout' },
      { label: 'Wishlist', href: '/wishlist' },
      { label: 'Profile', href: '/profile' },
      { label: 'My account', href: '/my-account' },
      { label: 'Orders', href: '/orders' },
      { label: 'About us', href: '/about-us' },
      { label: 'Privacy policy', href: '/privacy-policy' },
      { label: 'Terms and conditions', href: '/terms-and-conditions' },
      { label: 'Sign in', href: '/auth/login' },
      { label: 'Register', href: '/auth/register' },
      ...categories.filter((category) => category.slug).map((category) => ({
        label: `Category: ${category.name}`,
        href: `/shop?category=${encodeURIComponent(category.slug)}`,
      })),
      ...products.filter((product) => product.slug).map((product) => ({
        label: `Product: ${product.name}`,
        href: `/product/${product.slug}`,
      })),
    ]
    return [...new Map(options.map((option) => [option.href, option])).values()]
  }, [categories, products])
  const selectedCategoryImage = categoryImageOverrides.find((item) => item.categoryId === mediaCategoryId)
  const selectedSubcategoryImage = subcategoryImageOverrides.find((item) => item.categoryId === mediaCategoryId)
  const selectedMedia = mediaTarget === 'hero'
    ? selectedHeroMedia
    : mediaTarget === 'footerLogo'
      ? selectedFooterLogo
      : mediaTarget === 'banners'
      ? selectedBannerMedia
      : mediaTarget === 'customSection'
      ? (() => {
          const image = settings.customSections.find((section) => section.id === mediaCategoryId)?.imageMedia
          return image?._id ? [image] : []
        })()
      : mediaTarget === 'category'
        ? selectedCategoryImage ? [{ _id: selectedCategoryImage.mediaId, url: selectedCategoryImage.url }] : []
        : selectedSubcategoryImage ? [{ _id: selectedSubcategoryImage.mediaId, url: selectedSubcategoryImage.url }] : []

  const setActiveMedia = (selection) => {
    if (mediaTarget === 'hero') {
      setSelectedHeroMedia(selection)
      return
    }
    if (mediaTarget === 'footerLogo') {
      setSelectedFooterLogo(selection.slice(0, 1))
      return
    }
    if (mediaTarget === 'banners') {
      setSelectedBannerMedia(selection)
      return
    }
    if (mediaTarget === 'customSection') {
      const media = selection[0]
      setSettings((current) => ({
        ...current,
        customSections: current.customSections.map((section) => section.id === mediaCategoryId
          ? { ...section, imageMedia: media ? { _id: String(media._id), url: media.url } : null }
          : section),
      }))
      return
    }

    const media = selection[0]
    if (mediaTarget === 'category') {
      setCategoryImageOverrides((current) => [
        ...current.filter((item) => item.categoryId !== mediaCategoryId),
        ...(media ? [{
          categoryId: mediaCategoryId,
          mediaId: String(media._id),
          url: media.url,
        }] : []),
      ])
      return
    }

    setSubcategoryImageOverrides((current) => [
      ...current.filter((item) => item.categoryId !== mediaCategoryId),
      ...(media ? [{
        categoryId: mediaCategoryId,
        mediaId: String(media._id),
        url: media.url,
      }] : []),
    ])
  }

  const updateCustomSection = (id, field, value) => {
    setSettings((current) => ({
      ...current,
      customSections: current.customSections.map((section) => section.id === id
        ? { ...section, [field]: value }
        : section),
    }))
  }

  const addCustomSection = () => {
    if (settings.customSections.length >= 10) return
    const id = globalThis.crypto?.randomUUID?.() || `section-${Date.now()}`
    setSettings((current) => ({
      ...current,
      customSections: [...current.customSections, {
        id,
        enabled: true,
        eyebrow: '',
        title: 'Your new section',
        description: '',
        imageMedia: null,
        buttonLabel: '',
        buttonHref: '/shop',
        layout: 'image-right',
        placement: 'after-hero',
        imagePosition: 'center',
      }],
    }))
  }

  const moveCustomSection = (index, direction) => {
    setSettings((current) => {
      const nextIndex = index + direction
      if (nextIndex < 0 || nextIndex >= current.customSections.length) return current
      const customSections = [...current.customSections]
      ;[customSections[index], customSections[nextIndex]] = [customSections[nextIndex], customSections[index]]
      return { ...current, customSections }
    })
  }

  const removeCustomSection = (id) => {
    setSettings((current) => ({
      ...current,
      customSections: current.customSections.filter((section) => section.id !== id),
    }))
  }

  const toggleMarqueePath = (href) => {
    setSettings((current) => {
      const selected = current.marqueeHrefs || []
      const marqueeHrefs = selected.includes(href)
        ? selected.filter((item) => item !== href)
        : [...selected, href]
      return { ...current, marqueeHrefs, marqueeHref: marqueeHrefs[0] || '/shop' }
    })
  }

  const renderCategoryImageOverrides = (items, overrides, target, title) => (
    <div className="space-y-3 rounded-lg border p-4">
      <div>
        <h3 className="font-medium">{title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">Choose a homepage image, or use the category's saved image.</p>
      </div>
      <div className="max-h-96 space-y-2 overflow-y-auto">
        {items.map((category) => {
          const categoryId = String(category._id)
          const override = overrides.find((item) => item.categoryId === categoryId)
          const imageUrl = override?.url || category.image?.secure_url
          return (
            <div key={categoryId} className="flex items-center gap-3 rounded-md border p-2">
              <div className="relative size-14 shrink-0 overflow-hidden rounded bg-muted">
                {imageUrl && <Image src={imageUrl} alt={`${category.name} category`} fill unoptimized className="object-cover" />}
              </div>
              <span className="min-w-0 flex-1 truncate text-sm">{category.name}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => {
                setMediaCategoryId(categoryId)
                setMediaTarget(target)
                setMediaDialogOpen(true)
              }}>{override ? 'Change image' : 'Choose image'}</Button>
              {override && <Button type="button" variant="outline" size="sm" onClick={() => {
                const update = target === 'category' ? setCategoryImageOverrides : setSubcategoryImageOverrides
                update((current) => current.filter((item) => item.categoryId !== categoryId))
              }}>Use category image</Button>}
            </div>
          )
        })}
        {items.length === 0 && <p className="text-sm text-muted-foreground">No active categories are available.</p>}
      </div>
    </div>
  )

  const renderFeaturedSelection = (field, items, enabled, title) => {
    const selectedIds = settings[field]
    return (
      <div className="mt-4 space-y-4 rounded-lg border p-4">
        <div>
          <h3 className="font-medium">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">Select items, then use the arrows to arrange their storefront order.</p>
        </div>
        {enabled && (
          <>
            <ol className="space-y-2">
              {selectedIds.map((id, index) => {
                const item = items.find((entry) => String(entry._id) === id)
                return (
                  <li key={id} className="flex items-center gap-2 rounded-md bg-muted/50 p-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{item?.name || 'Unavailable item'}</span>
                    <Button type="button" variant="outline" size="icon" aria-label={`Move ${item?.name || 'item'} up`} disabled={index === 0} onClick={() => moveSelection(field, index, -1)}>
                      <ArrowUp size={15} />
                    </Button>
                    <Button type="button" variant="outline" size="icon" aria-label={`Move ${item?.name || 'item'} down`} disabled={index === selectedIds.length - 1} onClick={() => moveSelection(field, index, 1)}>
                      <ArrowDown size={15} />
                    </Button>
                    <Button type="button" variant="outline" size="icon" aria-label={`Remove ${item?.name || 'item'}`} onClick={() => toggleSelection(field, id)}>
                      <Trash2 size={15} />
                    </Button>
                  </li>
                )
              })}
            </ol>
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border p-3">
              {items.map((item) => {
                const id = String(item._id)
                return (
                  <label key={id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={selectedIds.includes(id)} onChange={() => toggleSelection(field, id)} className="size-4 accent-primary" />
                    <span>{item.name}</span>
                  </label>
                )
              })}
              {items.length === 0 && <p className="text-sm text-muted-foreground">No eligible items are available.</p>}
            </div>
          </>
        )}
      </div>
    )
  }

  const saveSettings = async (event) => {
    event.preventDefault()
    if (selectedBannerMedia.length > 6) {
      showToast('error', 'Choose no more than 6 homepage banner images.')
      return
    }
    if (settings.useFeaturedCategories && settings.featuredCategoryIds.length === 0) {
      showToast('error', 'Choose at least one featured category or switch back to all categories.')
      return
    }
    if (settings.useFeaturedSubcategories && settings.featuredSubcategoryIds.length === 0) {
      showToast('error', 'Choose at least one featured subcategory or switch back to all subcategories.')
      return
    }
    if (settings.useFeaturedProducts && settings.featuredProductIds.length === 0) {
      showToast('error', 'Choose at least one featured product or switch back to newest arrivals.')
      return
    }
    if (settings.marqueeEnabled && settings.marqueeHrefs.length === 0) {
      showToast('error', 'Choose at least one internal marquee destination.')
      return
    }
    if (!Number.isSafeInteger(Number(settings.freeDeliveryThreshold)) || Number(settings.freeDeliveryThreshold) < 1) {
      showToast('error', 'Enter a valid minimum order amount for free delivery.')
      return
    }
    if (!Number.isSafeInteger(Number(settings.marqueeDurationSeconds)) || Number(settings.marqueeDurationSeconds) < 15 || Number(settings.marqueeDurationSeconds) > 120) {
      showToast('error', 'Marquee duration must be between 15 and 120 seconds.')
      return
    }

    setSaving(true)
    try {
      const { data } = await axios.put('/api/homepage', {
        ...settings,
        showBenefits: settings.showBenefits === true,
        customSections: settings.customSections.map((section) => ({
          ...section,
          imageMedia: section.imageMedia?._id || null,
        })),
        freeDeliveryThreshold: Number(settings.freeDeliveryThreshold),
        marqueeDurationSeconds: Number(settings.marqueeDurationSeconds),
        marqueeHref: settings.marqueeHrefs[0] || '/shop',
        heroMedia: selectedHeroMedia[0]?._id || null,
        footerLogo: selectedFooterLogo[0]?._id || null,
        bannerMedia: selectedBannerMedia.map((media) => media._id),
        categoryImageOverrides: categoryImageOverrides.map(({ categoryId, mediaId }) => ({
          category: categoryId,
          media: mediaId,
        })),
        subcategoryImageOverrides: subcategoryImageOverrides.map(({ categoryId, mediaId }) => ({
          category: categoryId,
          media: mediaId,
        })),
      })
      if (!data.success) throw new Error(data.message || 'Homepage settings could not be saved.')
      showToast('success', data.message)
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: '', label: 'Homepage' },
      ]} />
      {loading ? <p role="status">Loading homepage settings…</p> : loadError ? (
        <p role="alert" className="rounded border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Homepage editor could not load its settings or catalog options: {loadError}. Refresh the page before making changes.
        </p>
      ) : (
        <form onSubmit={saveSettings} className="space-y-5">
          <Card className="gap-0 rounded py-0 shadow-sm">
            <CardHeader className="border-b px-4 pt-4 [.border-b]:pb-3">
              <h1 className="text-xl font-semibold">Homepage content</h1>
              <p className="text-sm text-muted-foreground">Manage homepage copy, visibility and the announcement marquee.</p>
            </CardHeader>
            <CardContent className="grid gap-6 p-4 sm:p-6 lg:grid-cols-2">
              <div className="space-y-4">
                <ToggleField label="Show hero section" checked={settings.showHero} onChange={(value) => updateToggle('showHero', value)} />
                {[
                  ['eyebrow', 'Hero eyebrow', 60],
                  ['headline', 'Hero headline', 100],
                  ['description', 'Hero description', 240],
                  ['buttonLabel', 'Hero button label', 40],
                  ['buttonHref', 'Hero button destination (internal path)', 200],
                  ['heroCornerText', 'Hero corner label', 60],
                  ['heroFooterText', 'Hero footer line', 80],
                ].map(([name, label, maxLength]) => (
                  <div key={name} className="space-y-2">
                    <Label htmlFor={name}>{label}</Label>
                    <Input id={name} name={name} value={settings[name]} onChange={updateField} maxLength={maxLength} required />
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div>
                  <Label>Main hero image</Label>
                  {selectedHeroMedia[0]?.url ? (
                    <div className="relative mt-2 aspect-[4/3] overflow-hidden rounded-xl border">
                      <Image src={selectedHeroMedia[0].url} alt="Selected homepage hero artwork" fill unoptimized className="object-cover" />
                    </div>
                  ) : (
                    <p className="mt-2 rounded-lg border border-dashed p-5 text-sm text-muted-foreground">Using the default hero artwork.</p>
                  )}
                  <div className="mt-3 flex gap-2">
                    <Button type="button" variant="outline" onClick={() => { setMediaTarget('hero'); setMediaDialogOpen(true) }}>Choose hero image</Button>
                    {selectedHeroMedia.length > 0 && <Button type="button" variant="outline" onClick={() => setSelectedHeroMedia([])}>Use default</Button>}
                  </div>
                </div>
                <div className="border-t pt-4">
                  <ToggleField label="Show side banner strip" checked={settings.showBannerStrip} onChange={(value) => updateToggle('showBannerStrip', value)} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={() => { setMediaTarget('banners'); setMediaDialogOpen(true) }}>
                      <ImagePlus size={16} className="mr-2" /> Manage banner images
                    </Button>
                    {selectedBannerMedia.length > 0 && <Button type="button" variant="outline" onClick={() => setSelectedBannerMedia([])}>Use default banners</Button>}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">Choose up to 6 images. Their order here is the storefront order. The category and product images use their existing admin editors.</p>
                  <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {selectedBannerMedia.map((media, index) => (
                      <li key={media._id} className="relative aspect-[4/3] overflow-hidden rounded-lg border">
                        <Image src={media.url} alt={`Homepage banner ${index + 1}`} fill unoptimized className="object-cover" />
                        <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                          <Button type="button" variant="secondary" size="icon" aria-label={`Move banner ${index + 1} up`} disabled={index === 0} onClick={() => setSelectedBannerMedia((current) => {
                            const next = [...current]
                            ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                            return next
                          })}><ArrowUp size={14} /></Button>
                          <Button type="button" variant="secondary" size="icon" aria-label={`Move banner ${index + 1} down`} disabled={index === selectedBannerMedia.length - 1} onClick={() => setSelectedBannerMedia((current) => {
                            const next = [...current]
                            ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
                            return next
                          })}><ArrowDown size={14} /></Button>
                          <Button type="button" variant="destructive" size="icon" aria-label={`Remove banner ${index + 1}`} onClick={() => setSelectedBannerMedia((current) => current.filter((item) => item._id !== media._id))}><Trash2 size={14} /></Button>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="space-y-3 border-t pt-4 lg:col-span-2">
                <ToggleField label="Show scrolling marquee" checked={settings.marqueeEnabled} onChange={(value) => updateToggle('marqueeEnabled', value)} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="marqueeText">Marquee text</Label>
                    <Input id="marqueeText" name="marqueeText" value={settings.marqueeText} onChange={updateField} maxLength={140} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Marquee destinations</Label>
                    <details className="rounded-lg border">
                      <summary className="cursor-pointer px-3 py-2 text-sm">
                        Choose internal pages ({settings.marqueeHrefs.length} selected)
                      </summary>
                      <div className="max-h-64 space-y-2 overflow-y-auto border-t p-3">
                        {marqueePathOptions.map((option) => (
                          <label key={option.href} className="flex cursor-pointer items-start gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={settings.marqueeHrefs.includes(option.href)}
                              onChange={() => toggleMarqueePath(option.href)}
                              className="mt-0.5 size-4 accent-primary"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block">{option.label}</span>
                              <span className="block break-all text-xs text-muted-foreground">{option.href}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </details>
                  </div>
                </div>
                <div className="max-w-xl space-y-2 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="marqueeDurationSeconds">Marquee movement speed</Label>
                    <span className="text-sm font-medium">{settings.marqueeDurationSeconds}s per loop</span>
                  </div>
                  <input id="marqueeDurationSeconds" name="marqueeDurationSeconds" type="range" min="15" max="120" step="5" value={settings.marqueeDurationSeconds} onChange={updateField} className="w-full accent-primary" />
                  <p className="text-xs text-muted-foreground">More seconds means slower movement. Choose 15–120 seconds per loop.</p>
                </div>
                <ToggleField
                  label="Free delivery promotion"
                  description="When enabled, orders at or above your minimum get free delivery. When disabled, the regular Rs. 200 delivery fee applies to every order."
                  checked={settings.freeDeliveryEnabled}
                  onChange={(value) => updateToggle('freeDeliveryEnabled', value)}
                />
                <div className="max-w-sm space-y-2">
                  <Label htmlFor="freeDeliveryThreshold">Minimum order for free delivery (PKR)</Label>
                  <Input
                    id="freeDeliveryThreshold"
                    name="freeDeliveryThreshold"
                    type="number"
                    min="1"
                    max="10000000"
                    step="1"
                    value={settings.freeDeliveryThreshold}
                    onChange={updateField}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 rounded py-0 shadow-sm">
            <CardHeader className="border-b px-4 pt-4 [.border-b]:pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Custom homepage sections</h2>
                  <p className="text-sm text-muted-foreground">Add multiple sections, choose where each one appears, and set the image side and crop focus.</p>
                  <p className="mt-1 text-xs text-muted-foreground">{settings.customSections.length} of 10 sections</p>
                </div>
                <Button type="button" variant="outline" onClick={addCustomSection} disabled={settings.customSections.length >= 10}>
                  Add custom section
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4 sm:p-6">
              {settings.customSections.length === 0 ? (
                <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">No custom sections yet. Add one to build a section for the storefront.</p>
              ) : settings.customSections.map((section, index) => (
                <div key={section.id} className="space-y-4 rounded-xl border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <ToggleField
                      label={`Show custom section ${index + 1}`}
                      checked={section.enabled}
                      onChange={(value) => updateCustomSection(section.id, 'enabled', value)}
                    />
                    <div className="flex gap-2">
                      <Button type="button" size="icon" variant="outline" aria-label={`Move custom section ${index + 1} up`} disabled={index === 0} onClick={() => moveCustomSection(index, -1)}><ArrowUp size={15} /></Button>
                      <Button type="button" size="icon" variant="outline" aria-label={`Move custom section ${index + 1} down`} disabled={index === settings.customSections.length - 1} onClick={() => moveCustomSection(index, 1)}><ArrowDown size={15} /></Button>
                      <Button type="button" size="icon" variant="destructive" aria-label={`Remove custom section ${index + 1}`} onClick={() => removeCustomSection(section.id)}><Trash2 size={15} /></Button>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor={`custom-eyebrow-${section.id}`}>Small heading (optional)</Label>
                      <Input id={`custom-eyebrow-${section.id}`} value={section.eyebrow} maxLength={60} onChange={(event) => updateCustomSection(section.id, 'eyebrow', event.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`custom-title-${section.id}`}>Section heading</Label>
                      <Input id={`custom-title-${section.id}`} value={section.title} maxLength={100} onChange={(event) => updateCustomSection(section.id, 'title', event.target.value)} required />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor={`custom-description-${section.id}`}>Text</Label>
                      <Textarea id={`custom-description-${section.id}`} value={section.description} maxLength={500} rows={4} onChange={(event) => updateCustomSection(section.id, 'description', event.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`custom-layout-${section.id}`}>Layout</Label>
                      <select id={`custom-layout-${section.id}`} value={section.layout} onChange={(event) => updateCustomSection(section.id, 'layout', event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                        <option value="image-right">Text left, image right</option>
                        <option value="image-left">Image left, text right</option>
                        <option value="centered">Centered text</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`custom-placement-${section.id}`}>Place this section</Label>
                      <select id={`custom-placement-${section.id}`} value={section.placement || 'after-hero'} onChange={(event) => updateCustomSection(section.id, 'placement', event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                        <option value="after-hero">Below hero</option>
                        <option value="after-categories">Below categories</option>
                        <option value="after-fresh-finds">Below Fresh Finds</option>
                        <option value="after-benefits">Below benefits</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`custom-image-position-${section.id}`}>Image focus</Label>
                      <select id={`custom-image-position-${section.id}`} value={section.imagePosition || 'center'} onChange={(event) => updateCustomSection(section.id, 'imagePosition', event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                        <option value="top">Top</option>
                        <option value="center">Center</option>
                        <option value="bottom">Bottom</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`custom-button-label-${section.id}`}>Button label (optional)</Label>
                      <Input id={`custom-button-label-${section.id}`} value={section.buttonLabel} maxLength={50} onChange={(event) => updateCustomSection(section.id, 'buttonLabel', event.target.value)} placeholder="Explore now" />
                    </div>
                    {section.buttonLabel && (
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`custom-button-href-${section.id}`}>Button destination (internal path)</Label>
                        <Input id={`custom-button-href-${section.id}`} value={section.buttonHref} maxLength={200} onChange={(event) => updateCustomSection(section.id, 'buttonHref', event.target.value)} placeholder="/shop" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t pt-4">
                    {section.imageMedia?.url && <div className="relative size-20 overflow-hidden rounded-md border"><Image src={section.imageMedia.url} alt="Custom section image" fill unoptimized className="object-cover" /></div>}
                    <Button type="button" variant="outline" onClick={() => { setMediaTarget('customSection'); setMediaCategoryId(section.id); setMediaDialogOpen(true) }}>
                      <ImagePlus size={16} className="mr-2" /> {section.imageMedia?.url ? 'Change image' : 'Add image'}
                    </Button>
                    {section.imageMedia?.url && <Button type="button" variant="ghost" onClick={() => updateCustomSection(section.id, 'imageMedia', null)}>Remove image</Button>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-0 rounded py-0 shadow-sm">
            <CardHeader className="border-b px-4 pt-4 [.border-b]:pb-3">
              <h2 className="text-lg font-semibold">Homepage sections</h2>
              <p className="text-sm text-muted-foreground">Edit section headings, choose featured catalog items and reorder them.</p>
            </CardHeader>
            <CardContent className="grid gap-6 p-4 sm:p-6 lg:grid-cols-2">
              <div className="space-y-4">
                <ToggleField label="Show category section" checked={settings.showCategorySection} onChange={(value) => updateToggle('showCategorySection', value)} />
                {[
                  ['categoryHeading', 'Category section heading', 80],
                  ['categoryEyebrow', 'Subcategory eyebrow', 60],
                  ['categorySubheading', 'Subcategory heading', 80],
                  ['categoryLinkLabel', 'Category section button label', 60],
                ].map(([name, label, maxLength]) => (
                  <div key={name} className="space-y-2">
                    <Label htmlFor={name}>{label}</Label>
                    <Input id={name} name={name} value={settings[name]} onChange={updateField} maxLength={maxLength} required />
                  </div>
                ))}
                <ToggleField label="Choose featured categories" description="Off shows all visible top-level categories automatically." checked={settings.useFeaturedCategories} onChange={(value) => updateToggle('useFeaturedCategories', value)} />
                {renderFeaturedSelection('featuredCategoryIds', rootCategories, settings.useFeaturedCategories, 'Featured categories')}
                {renderCategoryImageOverrides(rootCategories, categoryImageOverrides, 'category', 'Category section images')}
                <ToggleField label="Choose featured subcategories" description="Off shows subcategories belonging to the displayed categories." checked={settings.useFeaturedSubcategories} onChange={(value) => updateToggle('useFeaturedSubcategories', value)} />
                {renderFeaturedSelection('featuredSubcategoryIds', subcategories, settings.useFeaturedSubcategories, 'Featured subcategories')}
                {renderCategoryImageOverrides(subcategories, subcategoryImageOverrides, 'subcategory', 'Subcategory images')}
              </div>

              <div className="space-y-4">
                <ToggleField label="Show fresh finds section" checked={settings.showFreshFinds} onChange={(value) => updateToggle('showFreshFinds', value)} />
                {[
                  ['freshFindsEyebrow', 'Fresh Finds eyebrow', 60],
                  ['freshFindsHeading', 'Fresh Finds heading', 80],
                  ['freshFindsDescription', 'Fresh Finds description', 200],
                  ['freshFindsLinkLabel', 'Fresh Finds button label', 60],
                ].map(([name, label, maxLength]) => (
                  <div key={name} className="space-y-2">
                    <Label htmlFor={name}>{label}</Label>
                    <Input id={name} name={name} value={settings[name]} onChange={updateField} maxLength={maxLength} required />
                  </div>
                ))}
                <ToggleField label="Choose featured products" description="Off shows the newest published products automatically." checked={settings.useFeaturedProducts} onChange={(value) => updateToggle('useFeaturedProducts', value)} />
                {renderFeaturedSelection('featuredProductIds', products, settings.useFeaturedProducts, 'Featured products')}
              </div>

              <div className="space-y-4 border-t pt-4">
                <ToggleField label="Show benefits section" checked={settings.showBenefits} onChange={(value) => updateToggle('showBenefits', value)} />
                {settings.benefits.map((benefit, index) => (
                  <div key={index} className="rounded-lg border p-3">
                    <p className="mb-3 text-sm font-semibold">Benefit {index + 1}</p>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor={`benefit-title-${index}`}>Title</Label>
                        <Input id={`benefit-title-${index}`} value={benefit.title} maxLength={80} onChange={(event) => updateBenefit(index, 'title', event.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`benefit-text-${index}`}>Description</Label>
                        <Textarea id={`benefit-text-${index}`} value={benefit.text} maxLength={180} onChange={(event) => updateBenefit(index, 'text', event.target.value)} required />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 border-t pt-4">
                <ToggleField label="Show newsletter section" checked={settings.showNewsletter} onChange={(value) => updateToggle('showNewsletter', value)} />
                <div className="space-y-2">
                  <Label htmlFor="newsletterHeadline">Newsletter heading</Label>
                  <Input id="newsletterHeadline" name="newsletterHeadline" value={settings.newsletterHeadline} onChange={updateField} maxLength={100} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newsletterDescription">Newsletter description</Label>
                  <Textarea id="newsletterDescription" name="newsletterDescription" value={settings.newsletterDescription} onChange={updateField} maxLength={200} required />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 rounded py-0 shadow-sm">
            <CardHeader className="border-b px-4 pt-4 [.border-b]:pb-3">
              <h2 className="text-lg font-semibold">Store footer and invoice footer</h2>
              <p className="text-sm text-muted-foreground">Manage footer visibility, logo, links, contact details, location and invoice closing text.</p>
            </CardHeader>
            <CardContent className="space-y-6 p-4 sm:p-6">
              <ToggleField label="Show website footer" checked={settings.showFooter} onChange={(value) => updateToggle('showFooter', value)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <ToggleField label="Show animated footer watermark" checked={settings.showFooterWatermark} onChange={(value) => updateToggle('showFooterWatermark', value)} />
                <div className="space-y-2"><Label htmlFor="footerWatermarkText">Footer watermark text</Label><Input id="footerWatermarkText" name="footerWatermarkText" value={settings.footerWatermarkText} onChange={updateField} maxLength={40} /></div>
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  <h3 className="font-semibold">Brand and contact</h3>
                  <div className="space-y-2">
                    <Label>Footer logo</Label>
                    {selectedFooterLogo[0]?.url && <div className="relative h-20 w-48 overflow-hidden rounded border bg-white"><Image src={selectedFooterLogo[0].url} alt="Selected footer logo" fill unoptimized className="object-contain p-2" /></div>}
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" onClick={() => { setMediaTarget('footerLogo'); setMediaDialogOpen(true) }}>Choose footer logo</Button>
                      {selectedFooterLogo.length > 0 && <Button type="button" variant="outline" onClick={() => setSelectedFooterLogo([])}>Use default logo</Button>}
                    </div>
                  </div>
                  <div className="space-y-2"><Label htmlFor="footerBrandDescription">Brand description</Label><Textarea id="footerBrandDescription" name="footerBrandDescription" value={settings.footerBrandDescription} onChange={updateField} maxLength={240} /></div>
                  <div className="space-y-2"><Label htmlFor="footerEmail">Contact email</Label><Input id="footerEmail" name="footerEmail" type="email" value={settings.footerEmail} onChange={updateField} maxLength={160} required /></div>
                  <div className="space-y-2"><Label htmlFor="footerPhone">Contact phone</Label><Input id="footerPhone" name="footerPhone" type="tel" value={settings.footerPhone} onChange={updateField} maxLength={40} required /></div>
                  <div className="space-y-2"><Label htmlFor="footerWhatsapp">WhatsApp number</Label><Input id="footerWhatsapp" name="footerWhatsapp" type="tel" value={settings.footerWhatsapp} onChange={updateField} maxLength={40} required /></div>
                  <div className="space-y-2"><Label htmlFor="footerLocation">Location label</Label><Input id="footerLocation" name="footerLocation" value={settings.footerLocation} onChange={updateField} maxLength={160} /></div>
                  <div className="space-y-2"><Label htmlFor="footerLocationUrl">Map link (HTTPS)</Label><Input id="footerLocationUrl" name="footerLocationUrl" type="url" value={settings.footerLocationUrl} onChange={updateField} required /></div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Footer headings and links</h3>
                  {[
                    ['footerExploreHeading', 'Explore heading'],
                    ['footerCategoriesHeading', 'Categories heading'],
                    ['footerCareHeading', 'Customer care heading'],
                    ['footerContactHeading', 'Contact heading'],
                  ].map(([name, label]) => <div key={name} className="space-y-2"><Label htmlFor={name}>{label}</Label><Input id={name} name={name} value={settings[name]} onChange={updateField} maxLength={60} /></div>)}
                  {[
                    ['footerQuickLinks', 'Explore links'],
                    ['footerHelpLinks', 'Customer care links'],
                  ].map(([field, title]) => (
                    <div key={field} className="space-y-3 rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">{title}</h4><Button type="button" variant="outline" size="sm" disabled={settings[field].length >= 12} onClick={() => addFooterLink(field)}>Add link</Button></div>
                      {settings[field].map((link, index) => (
                        <div key={`${field}-${index}`} className="grid gap-2 rounded-md bg-muted/40 p-3 sm:grid-cols-[1fr_1.5fr_auto]">
                          <Input aria-label={`${title} ${index + 1} label`} value={link.label} placeholder="Label" maxLength={60} onChange={(event) => updateFooterLink(field, index, 'label', event.target.value)} required />
                          <Input aria-label={`${title} ${index + 1} link`} value={link.href} placeholder="/page, https://..., mailto:..." maxLength={500} onChange={(event) => updateFooterLink(field, index, 'href', event.target.value)} required />
                          <Button type="button" variant="destructive" size="icon" aria-label={`Remove ${title} ${index + 1}`} onClick={() => removeFooterLink(field, index)}><Trash2 size={15} /></Button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 border-t pt-5 lg:grid-cols-2">
                <div className="space-y-4">
                  <h3 className="font-semibold">Footer bottom bar</h3>
                  <div className="space-y-2"><Label htmlFor="footerCopyrightText">Copyright text (year is automatic)</Label><Input id="footerCopyrightText" name="footerCopyrightText" value={settings.footerCopyrightText} onChange={updateField} maxLength={160} /></div>
                  <div className="space-y-2"><Label htmlFor="footerPaymentText">Payment note</Label><Input id="footerPaymentText" name="footerPaymentText" value={settings.footerPaymentText} onChange={updateField} maxLength={100} /></div>
                  <div className="space-y-2"><Label htmlFor="footerBackToTopLabel">Back-to-top label</Label><Input id="footerBackToTopLabel" name="footerBackToTopLabel" value={settings.footerBackToTopLabel} onChange={updateField} maxLength={50} /></div>
                </div>
                <div className="space-y-4">
                  <h3 className="font-semibold">Invoice footer</h3>
                  <div className="space-y-2"><Label htmlFor="invoiceFooterThankYou">Thank-you message</Label><Input id="invoiceFooterThankYou" name="invoiceFooterThankYou" value={settings.invoiceFooterThankYou} onChange={updateField} maxLength={200} /></div>
                  <div className="space-y-2"><Label htmlFor="invoiceFooterWebsiteLabel">Website link text</Label><Input id="invoiceFooterWebsiteLabel" name="invoiceFooterWebsiteLabel" value={settings.invoiceFooterWebsiteLabel} onChange={updateField} maxLength={80} /></div>
                  <div className="space-y-2"><Label htmlFor="invoiceFooterWebsiteHref">Website link destination</Label><Input id="invoiceFooterWebsiteHref" name="invoiceFooterWebsiteHref" value={settings.invoiceFooterWebsiteHref} onChange={updateField} maxLength={500} required /></div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <ButtonLoading type="submit" loading={saving} text="Save homepage settings" />
          </div>
        </form>
      )}
      <MediaModel
        open={mediaDialogOpen}
        setOpen={setMediaDialogOpen}
        selectedMedia={selectedMedia}
        setSelectedMedia={setActiveMedia}
        isMultiple={mediaTarget === 'banners'}
        imageOnly
      />
    </div>
  )
}
