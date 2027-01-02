import mongoose from 'mongoose'
import './Category.model.js'
import './Media.model.js'
import './Product.model.js'

const homepageSettingsSchema = new mongoose.Schema({
    key: {
        type: String,
        default: 'home',
        unique: true,
    },
    eyebrow: { type: String, default: 'The new season is here' },
    headline: { type: String, default: 'Find your kind of everyday.' },
    description: { type: String, default: 'Thoughtful fits, feel-good essentials, and the little details that make an outfit yours.' },
    buttonLabel: { type: String, default: 'Explore the collection' },
    buttonHref: { type: String, default: '/shop' },
    heroMedia: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
        default: null,
    },
    bannerMedia: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
    }],
    marqueeEnabled: { type: Boolean, default: false },
    marqueeText: { type: String, default: 'New season styles, made for every day.' },
    marqueeHref: { type: String, default: '/shop' },
    marqueeHrefs: { type: [String], default: ['/shop'] },
    marqueeDurationSeconds: { type: Number, default: 45, min: 15, max: 120 },
    showFooter: { type: Boolean, default: true },
    showFooterWatermark: { type: Boolean, default: true },
    footerWatermarkText: { type: String, default: 'SMILISH' },
    footerLogo: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    footerBrandDescription: { type: String, default: 'Shop smart, live better — only at Smilish.' },
    footerEmail: { type: String, default: 'salishkhannn@gmail.com' },
    footerPhone: { type: String, default: '+923339257761' },
    footerWhatsapp: { type: String, default: '+923350336737' },
    footerLocation: { type: String, default: 'Karachi, Pakistan' },
    footerLocationUrl: { type: String, default: 'https://www.google.com/maps/search/?api=1&query=Karachi%2C%20Pakistan' },
    footerExploreHeading: { type: String, default: 'Explore' },
    footerQuickLinks: {
        type: [{ label: { type: String, trim: true }, href: { type: String, trim: true } }],
        default: [
            { label: 'Home', href: '/' },
            { label: 'Shop All', href: '/shop' },
            { label: 'About Us', href: '/about-us' },
            { label: 'Contact', href: '/#contact' },
        ],
    },
    footerCategoriesHeading: { type: String, default: 'Categories' },
    footerCareHeading: { type: String, default: 'Customer Care' },
    footerHelpLinks: {
        type: [{ label: { type: String, trim: true }, href: { type: String, trim: true } }],
        default: [
            { label: 'FAQ', href: 'mailto:salishkhannn@gmail.com?subject=Frequently%20asked%20question' },
            { label: 'Shipping Information', href: 'mailto:salishkhannn@gmail.com?subject=Shipping%20information' },
            { label: 'Returns & Refunds', href: '/terms-and-conditions#returns-refunds' },
            { label: 'Privacy Policy', href: '/privacy-policy' },
        ],
    },
    footerContactHeading: { type: String, default: 'Say Hello' },
    footerCopyrightText: { type: String, default: 'Smilish. All Rights Reserved.' },
    footerPaymentText: { type: String, default: 'Cash on Delivery Available' },
    footerBackToTopLabel: { type: String, default: 'Back to top' },
    invoiceFooterThankYou: { type: String, default: 'Thank you for shopping with Smilish!' },
    invoiceFooterWebsiteLabel: { type: String, default: 'Visit us online' },
    invoiceFooterWebsiteHref: { type: String, default: '/' },
    freeDeliveryEnabled: { type: Boolean, default: false },
    freeDeliveryThreshold: { type: Number, default: 2000 },
    heroCornerText: { type: String, default: 'STYLE WITHOUT LIMITS' },
    heroFooterText: { type: String, default: 'MADE FOR EVERYDAY MOMENTS' },
    showHero: { type: Boolean, default: true },
    showBannerStrip: { type: Boolean, default: true },
    showCategorySection: { type: Boolean, default: true },
    categoryHeading: { type: String, default: 'Shop by Category' },
    categoryEyebrow: { type: String, default: 'Explore more' },
    categorySubheading: { type: String, default: 'Browse by Category' },
    categoryLinkLabel: { type: String, default: 'Explore All Categories' },
    useFeaturedCategories: { type: Boolean, default: false },
    featuredCategoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    categoryImageOverrides: [{
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: true,
        },
        media: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Media',
            required: true,
        },
    }],
    useFeaturedSubcategories: { type: Boolean, default: false },
    featuredSubcategoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    subcategoryImageOverrides: [{
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: true,
        },
        media: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Media',
            required: true,
        },
    }],
    showFreshFinds: { type: Boolean, default: true },
    freshFindsEyebrow: { type: String, default: 'Picked for you' },
    freshFindsHeading: { type: String, default: 'Fresh Finds' },
    freshFindsDescription: { type: String, default: 'New favourites, waiting to become yours.' },
    freshFindsLinkLabel: { type: String, default: 'Explore all styles' },
    useFeaturedProducts: { type: Boolean, default: false },
    featuredProductIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    showBenefits: { type: Boolean, default: true },
    customSections: {
        type: [{
            id: { type: String, required: true, trim: true },
            enabled: { type: Boolean, default: true },
            eyebrow: { type: String, default: '', trim: true },
            title: { type: String, required: true, trim: true },
            description: { type: String, default: '', trim: true },
            imageMedia: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
            buttonLabel: { type: String, default: '', trim: true },
            buttonHref: { type: String, default: '/shop', trim: true },
            layout: { type: String, enum: ['image-left', 'image-right', 'centered'], default: 'image-right' },
            placement: { type: String, enum: ['after-hero', 'after-categories', 'after-fresh-finds', 'after-benefits'], default: 'after-hero' },
            imagePosition: { type: String, enum: ['top', 'center', 'bottom'], default: 'center' },
        }],
        default: [],
    },
    benefits: {
        type: [{
            title: { type: String, required: true, trim: true },
            text: { type: String, required: true, trim: true },
        }],
        default: [
            { title: 'Made to feel good', text: 'Styles you will reach for, season after season.' },
            { title: 'Easy, thoughtful shopping', text: 'A smoother experience from first look to checkout.' },
            { title: 'Save what you love', text: 'Keep your wishlist close and come back anytime.' },
        ],
    },
    showNewsletter: { type: Boolean, default: true },
    newsletterHeadline: { type: String, default: 'A little more lovely in your inbox.' },
    newsletterDescription: { type: String, default: 'Stay connected with all things lovely from Smilish.' },
}, { timestamps: true })

const cachedHomepageSettingsModel = mongoose.models.HomepageSettings
if (cachedHomepageSettingsModel) {
    const newPaths = Object.fromEntries(
        Object.entries(homepageSettingsSchema.obj)
            .filter(([path]) => !cachedHomepageSettingsModel.schema.path(path))
    )
    if (Object.keys(newPaths).length) cachedHomepageSettingsModel.schema.add(newPaths)
}

const HomepageSettingsModel = cachedHomepageSettingsModel
    || mongoose.model('HomepageSettings', homepageSettingsSchema, 'homepagesettings')

export default HomepageSettingsModel
