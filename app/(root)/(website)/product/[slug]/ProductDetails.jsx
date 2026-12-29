'use client'

import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { WEBSITE_CART, WEBSITE_PRODUCT_DETAILS, WEBSITE_SHOP } from "@/routes/WebsiteRoute"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import axios from "axios"
import imgPlaceholder from '@/public/assests/images/img-placeholder.webp'
import { decode } from "entities"
import { useDispatch, useSelector } from "react-redux"
import { addIntoCart } from "@/store/reducer/cartReducer"
import { showToast } from "@/lib/showToast"
import { getWishlist, saveWishlist, wishlistEventName } from "@/lib/wishlist"
import ProductReview from "@/components/Application/Website/ProductReview"
import {
    Heart,
    Headphones,
    Minus,
    Plus,
    Ruler,
    ShieldCheck,
    ShoppingBag,
    Truck,
    X,
    ZoomIn,
} from "lucide-react"

const colorSwatches = {
    black: "#171717",
    white: "#f8f6f3",
    gray: "#a7a5a3",
    grey: "#a7a5a3",
    charcoal: "#454545",
    red: "#d74761",
    pink: "#e88ba2",
    "hot pink": "#e84a83",
    "light pink": "#f2b8c5",
    "pastel pink": "#f2c8d1",
    blue: "#557da8",
    navy: "#273651",
    "navy blue": "#273651",
    "midnight blue": "#191f3b",
    "royal blue": "#4169e1",
    "sky blue": "#78b9e8",
    "light blue": "#add8e6",
    "dark blue": "#17345c",
    green: "#5c806b",
    olive: "#808000",
    teal: "#168c8c",
    beige: "#d6c3a9",
    cream: "#f5eedc",
    brown: "#765844",
    yellow: "#e7c158",
    mustard: "#d6a928",
    orange: "#e88332",
    purple: "#9b79a5",
    lavender: "#b9a2d0",
    maroon: "#800000",
    burgundy: "#800020",
    wine: "#722f37",
    peach: "#f4b39b",
    gold: "#d4af37",
    silver: "#c0c0c0",
}

const getColorSwatch = (color) => {
    const normalizedColor = String(color || '')
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')

    if (colorSwatches[normalizedColor]) return colorSwatches[normalizedColor]

    const compoundColor = Object.entries(colorSwatches)
        .filter(([name]) => name.includes(' ') && ` ${normalizedColor} `.includes(` ${name} `))
        .sort(([firstName], [secondName]) => secondName.length - firstName.length)[0]
    if (compoundColor) return compoundColor[1]

    const colorWords = normalizedColor.split(' ').reverse()
    const fallbackColor = colorWords.find((word) => colorSwatches[word])
    return colorSwatches[fallbackColor] || '#e7ddd7'
}

const formatPrice = (price) => Number(price || 0).toLocaleString('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
})

const ProductDetails = ({
    product,
    variant,
    colors = [],
    sizes = [],
    reviewCount = 0,
    sizeChart,
    variants = [],
}) => {
    const dispatch = useDispatch()
    const cartStore = useSelector((store) => store.cartStore)
    const [activeThumb, setActiveThumb] = useState('')
    const [activeVariant, setActiveVariant] = useState(variant)
    const [qty, setQty] = useState(1)
    const [activeTab, setActiveTab] = useState('description')
    const [isZoomed, setIsZoomed] = useState(false)
    const [isSizeChartOpen, setIsSizeChartOpen] = useState(false)
    const [isSaved, setIsSaved] = useState(false)
    const [freeDeliveryEnabled, setFreeDeliveryEnabled] = useState(false)

    const media = activeVariant?.media?.length ? activeVariant.media : product?.media || []
    const selectedOptionValues = activeVariant?.optionValues || []
    const hasOptionGroups = Boolean(product?.optionGroups?.length)
    const descriptionHtml = useMemo(() => decode(product?.description || ''), [product?.description])
    const existingCartProduct = cartStore?.products?.some((cartProduct) =>
        cartProduct.productId === product?._id && cartProduct.variantId === activeVariant?._id
    )
    const discount = Number(activeVariant?.discountPercentage) ||
        (Number(activeVariant?.mrp) > Number(activeVariant?.sellingPrice)
            ? Math.round((1 - Number(activeVariant.sellingPrice) / Number(activeVariant.mrp)) * 100)
            : 0)

    useEffect(() => {
        setActiveThumb(variant?.media?.[0]?.secure_url || product?.media?.[0]?.secure_url || '')
        setActiveVariant(variant)
    }, [variant, product?.media])

    useEffect(() => {
        const syncWishlist = () => setIsSaved(getWishlist().some((item) => String(item._id) === String(product?._id)))
        syncWishlist()
        window.addEventListener(wishlistEventName(), syncWishlist)
        window.addEventListener('storage', syncWishlist)
        return () => {
            window.removeEventListener(wishlistEventName(), syncWishlist)
            window.removeEventListener('storage', syncWishlist)
        }
    }, [product?._id])

    useEffect(() => {
        let active = true
        axios.get('/api/homepage/settings')
            .then(({ data }) => {
                if (!data.success) throw new Error(data.message || 'Delivery settings could not be loaded.')
                if (active) setFreeDeliveryEnabled(Boolean(data.data.freeDeliveryEnabled))
            })
            .catch((error) => console.error('Product delivery settings error:', error.message))
        return () => { active = false }
    }, [])

    useEffect(() => {
        if (!isZoomed && !isSizeChartOpen) return
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setIsZoomed(false)
                setIsSizeChartOpen(false)
            }
        }
        window.addEventListener('keydown', handleEscape)
        return () => window.removeEventListener('keydown', handleEscape)
    }, [isZoomed, isSizeChartOpen])

    const selectVariant = (nextVariant) => {
        if (!nextVariant) {
            showToast('error', 'That option combination is not available.')
            return
        }
        setActiveVariant(nextVariant)
        setActiveThumb(nextVariant.media?.[0]?.secure_url || product?.media?.[0]?.secure_url || '')
    }

    const handleOptionChange = (key, value) => {
        const nextOptions = product.optionGroups.map((group) => ({
            key: group.key,
            value: group.key === key
                ? value
                : selectedOptionValues.find((option) => option.key === group.key)?.value,
        }))
        if (nextOptions.some((option) => !option.value)) {
            showToast('error', 'This product has an incomplete variant setup.')
            return
        }
        const nextVariant = variants.find((item) =>
            nextOptions.length === item.optionValues?.length &&
            nextOptions.every((option) => item.optionValues.some((itemOption) =>
                itemOption.key === option.key && itemOption.value === option.value
            ))
        )
        selectVariant(nextVariant)
    }

    const isOptionAvailable = (key, value) => {
        const otherOptions = selectedOptionValues.filter((option) => option.key !== key)
        return variants.some((item) =>
            item.optionValues?.some((option) => option.key === key && option.value === value) &&
            otherOptions.every((selected) => item.optionValues?.some((option) =>
                option.key === selected.key && option.value === selected.value
            ))
        )
    }

    const handleLegacyOptionChange = (key, value) => {
        const nextColor = key === 'color' ? value : activeVariant?.color
        const nextSize = key === 'size' ? value : activeVariant?.size
        selectVariant(variants.find((item) => item.color === nextColor && item.size === nextSize))
    }

    const isLegacyOptionAvailable = (key, value) => variants.some((item) =>
        item[key] === value &&
        (key === 'color' || item.color === activeVariant?.color) &&
        (key === 'size' || item.size === activeVariant?.size)
    )

    const handleWishlist = () => {
        const wishlist = getWishlist()
        const nextWishlist = isSaved
            ? wishlist.filter((item) => String(item._id) !== String(product._id))
            : [...wishlist, {
                _id: product._id,
                name: product.name,
                slug: product.slug,
                sellingPrice: activeVariant?.sellingPrice || product.sellingPrice,
                media: product.media?.map((item) => ({
                    secure_url: item.secure_url,
                    alt: item.alt,
                    title: item.title,
                })) || [],
            }]
        saveWishlist(nextWishlist)
        setIsSaved(!isSaved)
        showToast('success', isSaved ? 'Removed from your wishlist.' : 'Added to your wishlist.')
    }

    const handleAddToCart = () => {
        if (!activeVariant) {
            showToast('error', 'Please select an available product option.')
            return
        }
        if (activeVariant.stock !== null && activeVariant.stock !== undefined && Number(activeVariant.stock) < qty) {
            showToast('error', activeVariant.stock < 1 ? 'This option is out of stock.' : `Only ${activeVariant.stock} left in stock.`)
            return
        }
        dispatch(addIntoCart({
            productId: product._id,
            variantId: activeVariant._id,
            name: product.name,
            url: product.slug,
            size: activeVariant.size,
            color: activeVariant.color,
            optionValues: activeVariant.optionValues || [],
            mrp: activeVariant.mrp,
            sellingPrice: activeVariant.sellingPrice,
            discountPercentage: activeVariant.discountPercentage || 0,
            media: activeThumb || activeVariant.media?.[0]?.secure_url,
            stock: activeVariant.stock ?? null,
            qty,
        }))
        showToast('success', 'Product added into cart.')
    }

    const changeQuantity = (amount) => {
        setQty((current) => {
            const next = Math.max(1, current + amount)
            const stock = activeVariant?.stock
            return stock !== null && stock !== undefined ? Math.max(1, Math.min(next, Number(stock) || 1)) : next
        })
    }

    const openReviews = () => {
        setActiveTab('reviews')
        window.setTimeout(() => document.getElementById('product-information')?.scrollIntoView({ behavior: 'smooth' }), 0)
    }

    const renderSizeChart = () => {
        if (!sizeChart) {
            return <p className="text-sm text-[#756d69]">A size guide is not available for this product.</p>
        }
        if (sizeChart.type === 'image' && sizeChart.media?.secure_url) {
            return (
                <Image
                    src={sizeChart.media.secure_url}
                    width={900}
                    height={700}
                    alt={sizeChart.media.alt || sizeChart.name}
                    className="mx-auto h-auto max-h-[70vh] w-auto max-w-full rounded-xl object-contain"
                />
            )
        }
        if (sizeChart.type === 'measurements') {
            return (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                        <thead>
                            <tr>
                                {sizeChart.columns?.map((column) => (
                                    <th key={column.key} className="border-b border-[#eaded9] px-4 py-3 font-semibold">{column.label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {sizeChart.rows?.map((row, rowIndex) => (
                                <tr key={rowIndex} className="even:bg-[#fbf6f3]">
                                    {row.values?.map((value, cellIndex) => (
                                        <td key={cellIndex} className="border-b border-[#eaded9] px-4 py-3">{value}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )
        }
        return <p className="text-sm text-[#756d69]">Size guide details are not available.</p>
    }

    const activeImage = media.find((item) => item.secure_url === activeThumb)?.secure_url ||
        activeThumb || imgPlaceholder.src

    return (
        <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-5 sm:px-7 lg:px-12">
            <div className="mb-5">
                <Breadcrumb>
                    <BreadcrumbList>
                        <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem><BreadcrumbLink href={WEBSITE_SHOP}>Shop</BreadcrumbLink></BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbLink asChild>
                                <Link href={WEBSITE_PRODUCT_DETAILS(product?.slug)}>{product?.name}</Link>
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            </div>

            <section className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-12">
                <div className="grid gap-3 sm:grid-cols-[76px_minmax(0,1fr)] lg:sticky lg:top-24">
                    <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:max-h-[620px] sm:flex-col sm:overflow-y-auto sm:overflow-x-hidden">
                        {media.map((item, index) => (
                            <button
                                type="button"
                                key={item._id || item.secure_url || index}
                                onClick={() => setActiveThumb(item.secure_url)}
                                aria-label={`View product image ${index + 1}`}
                                aria-pressed={item.secure_url === activeThumb}
                                className={`relative size-[68px] shrink-0 overflow-hidden rounded-xl border bg-[#f7f0ec] transition sm:size-[76px] ${
                                    item.secure_url === activeThumb ? 'border-2 border-[#df3f60]' : 'border-[#eaded9] hover:border-[#d98998]'
                                }`}
                            >
                                <Image
                                    src={item.secure_url || imgPlaceholder.src}
                                    alt={item.alt || item.title || `${product.name} image ${index + 1}`}
                                    fill
                                    sizes="76px"
                                    className="object-cover"
                                />
                            </button>
                        ))}
                    </div>

                    <div className="group relative order-1 aspect-[4/4.15] overflow-hidden rounded-2xl bg-[#f5eeea] sm:order-2">
                        <button
                            type="button"
                            onClick={() => setIsZoomed(true)}
                            aria-label="Zoom product image"
                            className="absolute inset-0 z-10 cursor-zoom-in"
                        />
                        <Image
                            src={activeImage}
                            alt={media.find((item) => item.secure_url === activeThumb)?.alt || product.name}
                            fill
                            priority
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 55vw, 600px"
                            className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03] sm:p-5"
                        />
                        <button
                            type="button"
                            onClick={handleWishlist}
                            aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
                            aria-pressed={isSaved}
                            className="absolute right-3 top-3 z-20 flex size-11 items-center justify-center rounded-full border border-[#eee2dd] bg-white/95 text-[#25211f] shadow-sm transition hover:text-[#df3f60]"
                        >
                            <Heart size={21} fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                        <span className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-2 text-xs font-medium shadow-sm">
                            <ZoomIn size={15} /> Zoom
                        </span>
                    </div>
                </div>

                <div className="min-w-0">
                    <p className="mb-2 inline-flex rounded-full bg-[#f9dce2] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#9c2943]">
                        {product?.category?.name || 'Smilish Collection'}
                    </p>
                    <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#171514] sm:text-4xl xl:text-[42px]">
                        {product.name}
                    </h1>
                    <button type="button" onClick={openReviews} className="mt-3 flex items-center gap-2 text-sm">
                        <span className="flex items-center gap-0.5 text-[#f59a00]" aria-label="Customer ratings">
                            {Array.from({ length: 5 }, (_, index) => <span key={index} aria-hidden="true">★</span>)}
                        </span>
                        <span className="text-[#514a47]">({Number(reviewCount) || 0} Reviews)</span>
                    </button>

                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-3xl font-semibold tracking-tight text-[#191615]">{formatPrice(activeVariant?.sellingPrice)}</span>
                        {Number(activeVariant?.mrp) > Number(activeVariant?.sellingPrice) && (
                            <>
                                <span className="text-lg text-[#897f7b] line-through">{formatPrice(activeVariant.mrp)}</span>
                                {discount > 0 && <span className="rounded-lg bg-[#df3f60] px-3 py-1.5 text-sm font-semibold text-white">-{discount}%</span>}
                            </>
                        )}
                    </div>

                    {descriptionHtml && (
                        <div
                            className="product-description-preview mt-3 line-clamp-3 text-[15px] leading-6 text-[#514a47]"
                            dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                        />
                    )}

                    {hasOptionGroups ? (
                        <div className="mt-5 space-y-4">
                            {product.optionGroups.map((group) => {
                                const selected = selectedOptionValues.find((option) => option.key === group.key)?.value
                                return (
                                    <div key={group.key}>
                                        <p className="mb-2 text-sm font-semibold">{group.label}: <span className="font-normal">{selected || 'Choose an option'}</span></p>
                                        <div className="flex flex-wrap gap-2">
                                            {group.values.map((value) => {
                                                const available = isOptionAvailable(group.key, value)
                                                return (
                                                    <button
                                                        type="button"
                                                        key={value}
                                                        disabled={!available}
                                                        onClick={() => handleOptionChange(group.key, value)}
                                                        aria-pressed={value === selected}
                                                        className={`min-w-11 rounded-full border px-4 py-2 text-sm transition ${
                                                            value === selected
                                                                ? 'border-[#df3f60] bg-[#df3f60] text-white'
                                                                : 'border-[#e7d8d2] bg-white hover:border-[#df3f60]'
                                                        } ${!available ? 'cursor-not-allowed opacity-35 line-through' : ''}`}
                                                    >
                                                        {value}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="mt-5 space-y-4">
                            {colors.filter(Boolean).length > 0 && (
                                <div>
                                    <p className="mb-2 text-sm font-semibold">Color: <span className="font-normal">{activeVariant?.color}</span></p>
                                    <div className="flex flex-wrap gap-3">
                                        {colors.filter(Boolean).map((color) => {
                                            const swatch = getColorSwatch(color)
                                            return (
                                                <button
                                                    type="button"
                                                    key={color}
                                                    onClick={() => handleLegacyOptionChange('color', color)}
                                                    disabled={!isLegacyOptionAvailable('color', color)}
                                                    aria-label={color}
                                                    aria-pressed={color === activeVariant?.color}
                                                    title={color}
                                                    className={`flex size-9 items-center justify-center rounded-full border-2 transition ${
                                                        color === activeVariant?.color ? 'border-[#df3f60] ring-2 ring-[#df3f60]/15 ring-offset-2' : 'border-white shadow-[0_0_0_1px_#e8ddd7]'
                                                    } ${!isLegacyOptionAvailable('color', color) ? 'cursor-not-allowed opacity-35' : ''}`}
                                                >
                                                    <span className="size-[26px] rounded-full border border-black/10" style={{ backgroundColor: swatch || '#e7ddd7' }}>
                                                        {!swatch && <span className="sr-only">{color}</span>}
                                                    </span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}
                            {sizes.filter(Boolean).length > 0 && (
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <p className="text-sm font-semibold">Size: <span className="font-normal">{activeVariant?.size || 'Choose a size'}</span></p>
                                        {sizeChart && (
                                            <button type="button" onClick={() => setIsSizeChartOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#bd314f] hover:underline">
                                                <Ruler size={16} /> Size Guide
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {sizes.filter(Boolean).map((size) => {
                                            const available = isLegacyOptionAvailable('size', size)
                                            return (
                                                <button
                                                    type="button"
                                                    key={size}
                                                    onClick={() => handleLegacyOptionChange('size', size)}
                                                    disabled={!available}
                                                    aria-pressed={size === activeVariant?.size}
                                                    className={`min-w-11 rounded-full border px-4 py-2 text-sm transition ${
                                                        size === activeVariant?.size
                                                            ? 'border-[#df3f60] bg-[#df3f60] font-semibold text-white'
                                                            : 'border-[#e7d8d2] bg-white hover:border-[#df3f60]'
                                                    } ${!available ? 'cursor-not-allowed opacity-35 line-through' : ''}`}
                                                >
                                                    {size}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {hasOptionGroups && sizeChart && (
                        <button type="button" onClick={() => setIsSizeChartOpen(true)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#bd314f] hover:underline">
                            <Ruler size={16} /> Size Guide
                        </button>
                    )}

                    <div className="mt-5">
                        <p className="mb-2 text-sm font-semibold">Quantity</p>
                        <div className="inline-flex h-10 items-center rounded-full border border-[#e7d8d2]">
                            <button
                                type="button"
                                onClick={() => changeQuantity(-1)}
                                disabled={qty <= 1}
                                aria-label="Decrease quantity"
                                className="flex size-10 items-center justify-center rounded-l-full text-[#514a47] transition hover:text-[#df3f60] disabled:opacity-40"
                            >
                                <Minus size={17} />
                            </button>
                            <input
                                type="number"
                                min="1"
                                value={qty}
                                aria-label="Quantity"
                                onChange={(event) => setQty(Math.max(1, Math.floor(Number(event.target.value) || 1)))}
                                step="1"
                                className="w-12 border-0 bg-transparent text-center text-sm outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => changeQuantity(1)}
                                aria-label="Increase quantity"
                                className="flex size-10 items-center justify-center rounded-r-full text-[#514a47] transition hover:text-[#df3f60]"
                            >
                                <Plus size={17} />
                            </button>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                        {existingCartProduct ? (
                            <Link
                                href={WEBSITE_CART}
                                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#df3f60] px-6 text-sm font-semibold text-white transition hover:bg-[#c93251]"
                            >
                                <ShoppingBag size={18} /> Go To Cart
                            </Link>
                        ) : (
                            <button
                                type="button"
                                disabled={!activeVariant}
                                onClick={handleAddToCart}
                                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#df3f60] px-6 text-sm font-semibold text-white transition hover:bg-[#c93251] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ShoppingBag size={18} /> Add To Cart
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleWishlist}
                            aria-pressed={isSaved}
                            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-[#df3f60] px-5 text-sm font-semibold text-[#a82c49] transition hover:bg-[#fff1f4]"
                        >
                            <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
                            {isSaved ? 'Saved to Wishlist' : 'Add to Wishlist'}
                        </button>
                    </div>

                    <div className="mt-5 grid grid-cols-3 divide-x divide-[#eaded9] border-t border-[#eaded9] py-4">
                         {/* <div className="flex flex-col items-center gap-1 px-2 text-center sm:flex-row sm:justify-center sm:text-left">
                            <Truck className="shrink-0" size={22} strokeWidth={1.6} />
                            <span className="text-[11px] leading-4 sm:text-xs"><strong className="block">{freeDeliveryEnabled ? 'Free Delivery' : 'Free Shipping'}</strong>{freeDeliveryEnabled ? 'On every order' : 'On orders above Rs. 2,000'}</span>
                        </div>
                        <div className="flex flex-col items-center gap-1 px-2 text-center sm:flex-row sm:justify-center sm:text-left">
                            <ShieldCheck className="shrink-0" size={22} strokeWidth={1.6} />
                            <span className="text-[11px] leading-4 sm:text-xs"><strong className="block">Secure Payments</strong>100% Secure</span>
                        </div>
                        <div className="flex flex-col items-center gap-1 px-2 text-center sm:flex-row sm:justify-center sm:text-left">
                            <Headphones className="shrink-0" size={22} strokeWidth={1.6} />
                            <span className="text-[11px] leading-4 sm:text-xs"><strong className="block">Easy Returns</strong>7 Days Return</span>
                        </div>  */}
                    </div>
                </div>
            </section>

            <section id="product-information" className="mt-7 scroll-mt-24 overflow-hidden rounded-2xl border border-[#efdfda] bg-white/70">
                <div role="tablist" aria-label="Product information" className="flex gap-6 overflow-x-auto border-b border-[#efdfda] px-4 sm:px-6">
                    {[
                        { id: 'description', label: 'Product Description' },
                        ...(sizeChart ? [{ id: 'size', label: 'Size Chart' }] : []),
                        { id: 'reviews', label: `Customer Reviews (${Number(reviewCount) || 0})` },
                    ].map((tab) => (
                        <button
                            type="button"
                            role="tab"
                            key={tab.id}
                            aria-selected={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`shrink-0 border-b-2 px-1 py-3 text-sm font-semibold transition ${
                                activeTab === tab.id ? 'border-[#df3f60] text-[#c62f4e]' : 'border-transparent text-[#514a47] hover:text-[#c62f4e]'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="p-5 sm:p-6">
                    {activeTab === 'description' && (
                        <div className="grid gap-6 md:grid-cols-[1.25fr_0.8fr_1fr] md:divide-x md:divide-[#eaded9]">
                            <div className="md:pr-6">
                                <h2 className="mb-2 font-serif text-2xl font-semibold">Product Description</h2>
                                <div className="product-rich-description text-sm leading-6 text-[#514a47]" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
                            </div>
                            <div className="md:px-6">
                                <h2 className="mb-2 font-serif text-2xl font-semibold">Size Guide</h2>
                                <p className="mb-4 text-sm leading-6 text-[#514a47]">
                                    {sizeChart ? `Find your perfect fit with ${sizeChart.name}.` : 'Size information is not available for this product.'}
                                </p>
                                {sizeChart && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('size')}
                                        className="inline-flex items-center gap-2 rounded-full border border-[#df3f60] px-4 py-2.5 text-sm font-semibold text-[#a82c49] transition hover:bg-[#fff1f4]"
                                    >
                                        <Ruler size={16} /> View Size Chart
                                    </button>
                                )}
                            </div>
                            <div className="md:pl-6">
                                <h2 className="mb-2 font-serif text-2xl font-semibold">Customer Reviews</h2>
                                <p className="mb-1 text-[#f59a00]" aria-label="5 out of 5 stars">★★★★★</p>
                                <p className="mb-4 text-sm text-[#514a47]">{Number(reviewCount) || 0} Reviews</p>
                                <button
                                    type="button"
                                    onClick={openReviews}
                                    className="w-full rounded-full border border-[#df3f60] px-4 py-2.5 text-sm font-semibold text-[#a82c49] transition hover:bg-[#fff1f4]"
                                >
                                    Write a Review
                                </button>
                            </div>
                        </div>
                    )}
                    {activeTab === 'size' && (
                        <div>
                            <h2 className="mb-4 font-serif text-2xl font-semibold">{sizeChart?.name || 'Size Guide'}</h2>
                            {renderSizeChart()}
                        </div>
                    )}
                    {activeTab === 'reviews' && <ProductReview productId={product._id} />}
                </div>
            </section>

            {isZoomed && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Zoomed product image"
                    onClick={() => setIsZoomed(false)}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
                >
                    <button
                        type="button"
                        onClick={() => setIsZoomed(false)}
                        aria-label="Close image zoom"
                        className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white text-black"
                    >
                        <X size={22} />
                    </button>
                    <div className="relative h-[85vh] w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
                        <Image src={activeImage} alt={product.name} fill sizes="90vw" className="object-contain" />
                    </div>
                </div>
            )}

            {isSizeChartOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={sizeChart?.name || 'Size Guide'}
                    onClick={() => setIsSizeChartOpen(false)}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
                >
                    <div className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-5 shadow-xl sm:p-8" onClick={(event) => event.stopPropagation()}>
                        <button
                            type="button"
                            onClick={() => setIsSizeChartOpen(false)}
                            aria-label="Close size guide"
                            className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-[#f7f0ec] text-[#514a47]"
                        >
                            <X size={19} />
                        </button>
                        <h2 className="mb-5 pr-10 font-serif text-2xl font-semibold">{sizeChart?.name || 'Size Guide'}</h2>
                        {renderSizeChart()}
                    </div>
                </div>
            )}
        </main>
    )
}

export default ProductDetails
