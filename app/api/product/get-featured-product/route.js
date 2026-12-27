import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import ProductModel from "@/models/Product.model"
import { getPublicCategories } from "@/lib/categoryVisibility"

export async function GET() {
    try {
        await connectDB()

        const categories = await getPublicCategories()
        const categoryIds = categories.map((category) => category._id)
        const getProduct = categoryIds.length
            ? await ProductModel.find({
                deletedAt: null,
                category: { $in: categoryIds },
            }).sort({ createdAt: -1 }).populate('media').limit(8).lean()
            : []
        return response(true, 200, 'Product found.', getProduct)

    } catch (error) {
        return catchError(error)
    }
}