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

const homepageSchema = z.object({
    eyebrow: z.string().trim().min(1).max(60),
    headline: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(240),
    buttonLabel: z.string().trim().min(1).max(40),
    buttonHref: z.string().trim().min(1).max(200).refine((value) => value.startsWith('/') && !value.startsWith('//')),
    heroMedia: z.string().regex(/^[a-f\d]{24}$/i).nullable(),
})

export async function GET() {
    try {
        await connectDB()
        const [settings, categories] = await Promise.all([
            HomepageSettingsModel.findOne({ key: 'home' }).populate('heroMedia', 'secure_url alt').lean(),
            getPublicCategories({ populateImage: true }),
        ])
        const publicCategoryIds = categories.map((category) => category._id)
        const products = publicCategoryIds.length
            ? await ProductModel.find({
                deletedAt: null,
                category: { $in: publicCategoryIds },
                $or: [{ status: 'published' }, { status: { $exists: false } }],
            }).sort({ createdAt: -1 }).limit(8).populate('media').lean()
            : []

        const pricedProducts = products.map((product) => ({
            ...product,
            ...(product.discountType ? calculateProductPrice(product) : {}),
        }))

        return response(true, 200, 'Homepage data loaded.', {
            settings: settings || null,
            categories,
            products: pricedProducts,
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

        const { heroMedia, ...content } = parsed.data
        if (heroMedia) {
            const media = await MediaModel.findOne({ _id: heroMedia, deletedAt: null }).select('secure_url')
            if (!media) return response(false, 400, 'Selected hero image was not found.')
            if (isVideoMediaUrl(media.secure_url)) {
                return response(false, 400, 'Hero artwork must be an image, not a video.')
            }
        }

        const settings = await HomepageSettingsModel.findOneAndUpdate(
            { key: 'home' },
            { ...content, heroMedia: heroMedia || null },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        ).populate('heroMedia', 'secure_url alt')

        return response(true, 200, 'Homepage updated successfully.', settings)
    } catch (error) {
        return catchError(error)
    }
}
