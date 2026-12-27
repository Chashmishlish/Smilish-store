import { connectDB } from "@/lib/databaseConnection"
import { sortSizes } from "@/lib/sortSizes"
import { catchError, response } from "@/lib/helperFunction"
import ProductModel from "@/models/Product.model"
import ProductVariantModel from "@/models/ProductVariant.model"
import ReviewModel from "@/models/Review.model"
import SizeChartModel from "@/models/SizeChart.model"
import { getPublicCategories } from "@/lib/categoryVisibility"
import { getEffectiveVariantPrice } from "@/lib/productPricing"
import { isVariantCombinationValid } from "@/lib/productSchemas"

export async function GET(request, { params }) {
    try {

        await connectDB()

        const getParams = await params;
        const slug = getParams.slug;

        const searchParams = request.nextUrl.searchParams;
        const size = searchParams.get('size');
        const color = searchParams.get('color');

        if (!slug) {
            return response(false, 404, 'Product not found.');
        }

        const publicCategories = await getPublicCategories()
        const publicCategoryIds = publicCategories.map((category) => category._id)
        if (!publicCategoryIds.length) {
            return response(false, 404, 'Product not found.')
        }

        // get product
        const getProduct = await ProductModel.findOne({
            slug,
            deletedAt: null,
            category: { $in: publicCategoryIds },
            $or: [{ status: 'published' }, { status: { $exists: false } }],
        }).populate('media', 'secure_url').lean()

        if (!getProduct) {
            return response(false, 404, 'Product not found.')
        }

        const availableVariants = await ProductVariantModel.find({
            product: getProduct._id,
            deletedAt: null,
            $or: [{ status: 'published' }, { status: { $exists: false } }],
        }).populate('media', 'secure_url').lean()
        const validVariants = availableVariants.filter((availableVariant) =>
            isVariantCombinationValid(getProduct, availableVariant)
        )

        const selectedOptionsParam = searchParams.get('options')
        let variant
        if (selectedOptionsParam) {
            let selectedOptions
            try {
                selectedOptions = JSON.parse(selectedOptionsParam)
            } catch {
                return response(false, 400, 'Invalid product options.')
            }
            if (!selectedOptions || typeof selectedOptions !== 'object' || Array.isArray(selectedOptions)) {
                return response(false, 400, 'Invalid product options.')
            }
            const optionValues = Object.entries(selectedOptions).map(([key, value]) => ({ key, value }))
            if (optionValues.length !== getProduct.optionGroups?.length ||
                optionValues.some(({ key, value }) =>
                typeof value !== 'string' ||
                !getProduct.optionGroups?.some((group) => group.key === key)
            )) {
                return response(false, 400, 'Invalid product options.')
            }
            variant = validVariants.find((candidate) =>
                optionValues.every((option) => candidate.optionValues.some((item) =>
                    item.key === option.key && item.value === option.value
                ))
            )
        } else {
            variant = validVariants.find((candidate) =>
                (!size || candidate.size === size) && (!color || candidate.color === color)
            ) || validVariants[0]
        }

        if (!variant) {
            if (getProduct.optionGroups?.length) {
                return response(false, 200, 'Choose a valid product option.', {
                    product: getProduct,
                    variant: null,
                    colors: [],
                    sizes: [],
                    reviewCount: await ReviewModel.countDocuments({ product: getProduct._id }),
                })
            }
            return response(false, 404, 'Product not found.')
        }

        // get color and size
        const getColor = await ProductVariantModel.distinct('color', {
            product: getProduct._id,
            deletedAt: null,
            $or: [{ status: 'published' }, { status: { $exists: false } }],
        })

        // orderwise size {S, M, L, XL, XXL}
        const getSize = await ProductVariantModel.aggregate([
            { $match: { product: getProduct._id, deletedAt: null, $or: [{ status: 'published' }, { status: { $exists: false } }] } },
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

        // get review
        const review = await ReviewModel.countDocuments({ product: getProduct._id })

        const pricing = getEffectiveVariantPrice(getProduct, variant)
        const variantsWithPricing = validVariants.map((availableVariant) => ({
            ...availableVariant,
            ...getEffectiveVariantPrice(getProduct, availableVariant),
        }))
        const chart = getProduct.sizeChart
            ? await SizeChartModel.findOne({
                _id: getProduct.sizeChart,
                deletedAt: null,
            }).populate('media', 'secure_url alt').lean()
            : null
        const productData = {
            product: getProduct,
            variant: { ...variant, ...pricing },
            colors: getColor,
            sizes: sortSizes(getSize.map(item => item.size)),
            reviewCount: review,
            sizeChart: chart,
            variants: variantsWithPricing,
        }

        return response(true, 200, 'Product data found', productData)


    } catch (error) {
        return catchError(error)
    }
}