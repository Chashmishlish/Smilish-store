import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import { isAuthenticated } from '@/lib/authentication'
import HomepageSettingsModel from '@/models/HomepageSettings.model'
import MediaModel from '@/models/Media.model'
import ProductModel from '@/models/Product.model'
import { z } from 'zod'
import { isVideoMediaUrl } from '@/lib/media'
import { getPublicCategories } from '@/lib/categoryVisibility'
import { calculateProductPrice } from '@/lib/productPricing'

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i)
const internalPathSchema = z.string().trim().min(1).max(200)
    .refine((value) => value.startsWith('/') && !value.startsWith('//'))
const footerLinkHrefSchema = z.string().trim().min(1).max(500).refine((value) =>
    (value.startsWith('/') && !value.startsWith('//')) ||
    value.startsWith('mailto:') || value.startsWith('tel:') ||
    /^https:\/\//i.test(value) || value.startsWith('#'),
    'Footer links must use an internal path, HTTPS, email, or phone link.'
)
const homepageSchema = z.object({
    eyebrow: z.string().trim().min(1).max(60),
    headline: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(240),
    buttonLabel: z.string().trim().min(1).max(40),
    buttonHref: internalPathSchema,
    heroMedia: objectIdSchema.nullable(),
    bannerMedia: z.array(objectIdSchema).max(6).refine((ids) => new Set(ids).size === ids.length),
    marqueeEnabled: z.boolean(),
    marqueeText: z.string().trim().min(1).max(140),
    marqueeHref: internalPathSchema,
    marqueeHrefs: z.array(internalPathSchema).max(1000)
        .refine((paths) => new Set(paths).size === paths.length),
    marqueeDurationSeconds: z.number().int().min(15).max(120),
    showFooter: z.boolean(),
    showFooterWatermark: z.boolean(),
    footerWatermarkText: z.string().trim().max(40),
    footerLogo: objectIdSchema.nullable(),
    footerBrandDescription: z.string().trim().max(240),
    footerEmail: z.string().trim().email().max(160),
    footerPhone: z.string().trim().min(3).max(40),
    footerWhatsapp: z.string().trim().min(3).max(40),
    footerLocation: z.string().trim().max(160),
    footerLocationUrl: z.string().trim().url().refine((value) => value.startsWith('https://')),
    footerExploreHeading: z.string().trim().max(60),
    footerQuickLinks: z.array(z.object({ label: z.string().trim().min(1).max(60), href: footerLinkHrefSchema })).max(12),
    footerCategoriesHeading: z.string().trim().max(60),
    footerCareHeading: z.string().trim().max(60),
    footerHelpLinks: z.array(z.object({ label: z.string().trim().min(1).max(60), href: footerLinkHrefSchema })).max(12),
    footerContactHeading: z.string().trim().max(60),
    footerCopyrightText: z.string().trim().max(160),
    footerPaymentText: z.string().trim().max(100),
    footerBackToTopLabel: z.string().trim().max(50),
    invoiceFooterThankYou: z.string().trim().max(200),
    invoiceFooterWebsiteLabel: z.string().trim().max(80),
    invoiceFooterWebsiteHref: footerLinkHrefSchema,
    freeDeliveryEnabled: z.boolean(),
    freeDeliveryThreshold: z.number().int().min(1).max(10000000),
    heroCornerText: z.string().trim().min(1).max(60),
    heroFooterText: z.string().trim().min(1).max(80),
    showHero: z.boolean(),
    showBannerStrip: z.boolean(),
    showCategorySection: z.boolean(),
    categoryHeading: z.string().trim().min(1).max(80),
    categoryEyebrow: z.string().trim().min(1).max(60),
    categorySubheading: z.string().trim().min(1).max(80),
    categoryLinkLabel: z.string().trim().min(1).max(60),
    useFeaturedCategories: z.boolean(),
    featuredCategoryIds: z.array(objectIdSchema).max(20).refine((ids) => new Set(ids).size === ids.length),
    categoryImageOverrides: z.array(z.object({
        category: objectIdSchema,
        media: objectIdSchema,
    })).max(100).refine((items) => new Set(items.map((item) => item.category)).size === items.length),
    useFeaturedSubcategories: z.boolean(),
    featuredSubcategoryIds: z.array(objectIdSchema).max(100).refine((ids) => new Set(ids).size === ids.length),
    subcategoryImageOverrides: z.array(z.object({
        category: objectIdSchema,
        media: objectIdSchema,
    })).max(100).refine((items) => new Set(items.map((item) => item.category)).size === items.length),
    showFreshFinds: z.boolean(),
    freshFindsEyebrow: z.string().trim().min(1).max(60),
    freshFindsHeading: z.string().trim().min(1).max(80),
    freshFindsDescription: z.string().trim().min(1).max(200),
    freshFindsLinkLabel: z.string().trim().min(1).max(60),
    useFeaturedProducts: z.boolean(),
    featuredProductIds: z.array(objectIdSchema).max(24).refine((ids) => new Set(ids).size === ids.length),
    showBenefits: z.boolean(),
    customSections: z.array(z.object({
        id: z.string().trim().min(1).max(64),
        enabled: z.boolean(),
        eyebrow: z.string().trim().max(60),
        title: z.string().trim().min(1).max(100),
        description: z.string().trim().max(500),
        imageMedia: objectIdSchema.nullable(),
        buttonLabel: z.string().trim().max(50),
        buttonHref: z.string().trim().max(200).refine((value) =>
            !value || (value.startsWith('/') && !value.startsWith('//')),
            'Custom section buttons must link to an internal page.'
        ),
        layout: z.enum(['image-left', 'image-right', 'centered']),
        placement: z.enum(['after-hero', 'after-categories', 'after-fresh-finds', 'after-benefits']),
        imagePosition: z.enum(['top', 'center', 'bottom']),
    })).max(10).refine((sections) => new Set(sections.map((section) => section.id)).size === sections.length),
    benefits: z.array(z.object({
        title: z.string().trim().min(1).max(80),
        text: z.string().trim().min(1).max(180),
    })).length(3),
    showNewsletter: z.boolean(),
    newsletterHeadline: z.string().trim().min(1).max(100),
    newsletterDescription: z.string().trim().min(1).max(200),
})

export async function GET() {
    try {
        await connectDB()
        const [settings, categories] = await Promise.all([
            HomepageSettingsModel.findOne({ key: 'home' })
                .populate('heroMedia', 'secure_url alt')
                .populate('footerLogo', 'secure_url alt')
                .populate('bannerMedia', 'secure_url alt')
                .populate('categoryImageOverrides.category', '_id')
                .populate('categoryImageOverrides.media', '_id secure_url alt')
                .populate('subcategoryImageOverrides.category', '_id')
                .populate('subcategoryImageOverrides.media', '_id secure_url alt')
                .populate('customSections.imageMedia', 'secure_url alt')
                .lean(),
            getPublicCategories({ populateImage: true }),
        ])
        const publicCategoryIds = categories.map((category) => category._id)
        let products = publicCategoryIds.length
            ? await ProductModel.find({
                deletedAt: null,
                category: { $in: publicCategoryIds },
                $or: [{ status: 'published' }, { status: { $exists: false } }],
                ...(settings?.useFeaturedProducts && settings.featuredProductIds?.length
                    ? { _id: { $in: settings.featuredProductIds } }
                    : {}),
            }).sort({ createdAt: -1 })
                .limit(settings?.useFeaturedProducts ? 24 : 8)
                .populate('media')
                .lean()
            : []

        const pricedProducts = products.map((product) => ({
            ...product,
            ...(product.discountType ? calculateProductPrice(product) : {}),
        }))
        if (settings?.useFeaturedProducts && settings.featuredProductIds?.length) {
            const productsById = new Map(pricedProducts.map((product) => [String(product._id), product]))
            products = settings.featuredProductIds
                .map((productId) => productsById.get(String(productId)))
                .filter(Boolean)
        } else {
            products = pricedProducts
        }

        return response(true, 200, 'Homepage data loaded.', {
            settings: settings
                ? {
                    ...settings,
                    showBenefits: settings.showBenefits === false || settings.showBenefits === 'false'
                        ? false
                        : true,
                }
                : null,
            categories,
            products,
        })
    } catch (error) {
        return catchError(error)
    }
}

export async function PUT(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) return response(false, 403, 'Unauthorized.')

        await connectDB()
        const parsed = homepageSchema.safeParse(await request.json())
        if (!parsed.success) return response(false, 400, 'Invalid homepage content.', parsed.error)

        const { heroMedia, bannerMedia, footerLogo, ...content } = parsed.data
        if (content.useFeaturedCategories && content.featuredCategoryIds.length === 0) {
            return response(false, 400, 'Choose at least one featured category.')
        }
        if (content.useFeaturedProducts && content.featuredProductIds.length === 0) {
            return response(false, 400, 'Choose at least one featured product.')
        }

        const mediaIds = [...new Set([
            heroMedia,
            footerLogo,
            ...bannerMedia,
            ...content.categoryImageOverrides.map((item) => item.media),
            ...content.subcategoryImageOverrides.map((item) => item.media),
            ...content.customSections.map((section) => section.imageMedia),
        ].filter(Boolean))]
        const mediaItems = mediaIds.length
            ? await MediaModel.find({ _id: { $in: mediaIds }, deletedAt: null }).select('_id secure_url').lean()
            : []
        if (mediaItems.length !== mediaIds.length) {
            return response(false, 400, 'One or more selected homepage images were not found.')
        }
        if (mediaItems.some((media) => isVideoMediaUrl(media.secure_url))) {
            return response(false, 400, 'Homepage artwork must use images, not videos.')
        }

        const publicCategories = await getPublicCategories()
        const categoryById = new Map(publicCategories.map((category) => [String(category._id), category]))
        if (content.useFeaturedCategories && content.featuredCategoryIds.some((id) =>
            !categoryById.has(id) || categoryById.get(id).parentCategory
        )) {
            return response(false, 400, 'Choose only active top-level categories for the homepage.')
        }
        if (content.marqueeEnabled && content.marqueeHrefs.length === 0) {
            return response(false, 400, 'Choose at least one internal marquee destination.')
        }
        if (content.categoryImageOverrides.some((item) =>
            !categoryById.has(item.category) || categoryById.get(item.category).parentCategory
        )) {
            return response(false, 400, 'Homepage category images can only be assigned to active top-level categories.')
        }
        if (content.useFeaturedSubcategories && content.featuredSubcategoryIds.length === 0) {
            return response(false, 400, 'Choose at least one featured subcategory.')
        }
        if (content.useFeaturedSubcategories && content.featuredSubcategoryIds.some((id) =>
            !categoryById.has(id) || !categoryById.get(id).parentCategory
        )) {
            return response(false, 400, 'Choose only active subcategories for the homepage.')
        }
        if (content.subcategoryImageOverrides.some((item) =>
            !categoryById.has(item.category) || !categoryById.get(item.category).parentCategory
        )) {
            return response(false, 400, 'Subcategory images can only be assigned to active subcategories.')
        }
        if (content.useFeaturedProducts && content.featuredProductIds.length) {
            const publicCategoryIds = publicCategories.map((category) => category._id)
            const products = await ProductModel.find({
                _id: { $in: content.featuredProductIds },
                deletedAt: null,
                category: { $in: publicCategoryIds },
                $or: [{ status: 'published' }, { status: { $exists: false } }],
            }).select('_id').lean()
            if (products.length !== content.featuredProductIds.length) {
                return response(false, 400, 'Choose only active products in visible categories.')
            }
        }

        const settings = await HomepageSettingsModel.findOneAndUpdate(
            { key: 'home' },
            {
                ...content,
                heroMedia: heroMedia || null,
                footerLogo: footerLogo || null,
                bannerMedia,
                marqueeHref: content.marqueeHrefs[0] || content.marqueeHref,
            },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        )
            .populate('heroMedia', 'secure_url alt')
            .populate('footerLogo', 'secure_url alt')
            .populate('bannerMedia', 'secure_url alt')
            .populate('categoryImageOverrides.category', '_id')
            .populate('categoryImageOverrides.media', '_id secure_url alt')
            .populate('subcategoryImageOverrides.category', '_id')
            .populate('subcategoryImageOverrides.media', '_id secure_url alt')
            .populate('customSections.imageMedia', 'secure_url alt')

        return response(true, 200, 'Homepage updated successfully.', settings)
    } catch (error) {
        return catchError(error)
    }
}
