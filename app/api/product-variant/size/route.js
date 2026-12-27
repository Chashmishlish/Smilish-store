import { connectDB } from "@/lib/databaseConnection"
import { sortSizes } from "@/lib/sortSizes"
import { catchError, response } from "@/lib/helperFunction"
import { getPublicCategories } from "@/lib/categoryVisibility"
import ProductModel from "@/models/Product.model"
import ProductVariantModel from "@/models/ProductVariant.model"

export async function GET() {
    try {
        await connectDB()

        const categories = await getPublicCategories()
        const productIds = categories.length
            ? await ProductModel.distinct('_id', {
                deletedAt: null,
                category: { $in: categories.map((category) => category._id) },
            })
            : []
        const getSize = productIds.length
            ? await ProductVariantModel.aggregate([
                { $match: { product: { $in: productIds }, deletedAt: null } },
                { $sort: { _id: 1 } },
                {
                    $group: {
                        _id: "$size",
                        first: { $first: "$_id" }
                    }
                },
                { $sort: { first: 1 } },
                { $project: { _id: 0, size: "$_id" } }
            ])
            : []

        const sizes = sortSizes(getSize.map(item => item.size))

        return response(true, 200, 'Size found.', sizes)

    } catch (error) {
        return catchError(error)
    }
}
