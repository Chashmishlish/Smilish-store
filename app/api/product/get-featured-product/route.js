import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import ProductModel from "@/models/Product.model"
import { getPublicCategories } from "@/lib/categoryVisibility"
import { calculateProductPrice } from "@/lib/productPricing"

export async function GET() {
    try {
        await connectDB()

        const categories = await getPublicCategories()
        const categoryIds = categories.map((category) => category._id)
        const getProduct = categoryIds.length
            ? await ProductModel.find({
                deletedAt: null,
                category: { $in: categoryIds },
                $or: [{ status: 'published' }, { status: { $exists: false } }],
            }).sort({ createdAt: -1 }).populate('media').limit(8).lean()
            : []
        const pricedProducts = getProduct.map((product) => ({
            ...product,
            ...(product.discountType ? calculateProductPrice(product) : {}),
        }))
        return response(true, 200, 'Product found.', pricedProducts)

    } catch (error) {
        return catchError(error)
    }
}