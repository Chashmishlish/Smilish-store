import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import ProductModel from "@/models/Product.model";
import { getPublicCategories, getPublicCategoryDescendantIds } from "@/lib/categoryVisibility";
import { calculateProductPrice, getEffectiveVariantPrice } from "@/lib/productPricing";
import { getProductPagination, normalizeProductSearch } from "@/lib/productSearch";

export async function GET(request) {
    try {

        await connectDB()
        const searchParams = request.nextUrl.searchParams;

        // get filters from query params
        const size = searchParams.get('size');
        const color = searchParams.get('color');
        const minPrice = parseInt(searchParams.get('minPrice')) || 0;
        const maxPrice = parseInt(searchParams.get('maxPrice')) || 1000000;
        const categorySlug = searchParams.get('category');
        const search = normalizeProductSearch(searchParams.get('q'))
        const hasMinPrice = searchParams.has('minPrice');
        const hasMaxPrice = searchParams.has('maxPrice');
        const hasVariantFilter = Boolean(size || color || hasMinPrice || hasMaxPrice);



        // // pagination
        // const limit = parseInt(searchParams.get('limit')) || 9;
        // const page = parseInt(searchParams.get('page')) || 0;
        // const skip = page * limit;

        // pagination
        const { limit, page } = getProductPagination(
            searchParams.get('page'),
            searchParams.get('limit')
        )
        const skip = page * limit;


        // sorting
        const sortOption = searchParams.get('sort') || 'default_sorting';
        let sortquery = {};
        if (sortOption === 'default_sorting') sortquery = { createdAt: -1 };
        if (sortOption === 'asc') sortquery = { name: 1 };
        if (sortOption === 'desc') sortquery = { name: -1 };
        if (sortOption === 'price_low_high') sortquery = { sellingPrice: 1 };
        if (sortOption === 'price_high_low') sortquery = { sellingPrice: -1 };

        const publicCategories = await getPublicCategories()
        const publicCategoryIds = publicCategories.map((category) => category._id)
        let categoryIds = publicCategoryIds
        if (categorySlug) {
            const requestedSlugs = new Set(categorySlug.split(',').map((slug) => slug.trim()).filter(Boolean))
            const selectedIds = publicCategories
                .filter((category) => requestedSlugs.has(category.slug))
                .map((category) => category._id)
            categoryIds = getPublicCategoryDescendantIds(publicCategories, selectedIds)
        }

        // match stage
        let matchStage = {
            deletedAt: null,
            category: { $in: categoryIds },
            $or: [{ status: 'published' }, { status: { $exists: false } }],
        }

        if (search) {
            matchStage.name = { $regex: search, $options: 'i' };
        }

        // aggregation pipeline
        const products = await ProductModel.aggregate([
            { $match: matchStage },
            { $sort: sortquery },
            { $skip: skip },
            { $limit: limit + 1 },
            {
                $lookup: {
                    from: 'productvariants',
                    localField: '_id',
                    foreignField: 'product',
                    as: 'variants',
                }
            },
            {
                $addFields: {
                    variants: {
                        $filter: {
                            input: "$variants",
                            as: "variant",
                            cond: {
                                $and: [
                                    { $eq: ["$$variant.deletedAt", null] },
                                    { $eq: [{ $ifNull: ["$$variant.status", "published"] }, "published"] },
                                    size ? { $in: ["$$variant.size", size.split(',')] } : { $literal: true },
                                    color ? { $in: ["$$variant.color", color.split(',')] } : { $literal: true },
                                    hasMinPrice ? { $gte: ["$$variant.sellingPrice", minPrice] } : { $literal: true },
                                    hasMaxPrice ? { $lte: ["$$variant.sellingPrice", maxPrice] } : { $literal: true },
                                ]
                            }

                        }
                    }
                }
            },
            ...(hasVariantFilter ? [{
                $match: {
                    variants: { $ne: [] }
                }
            }] : []),
            {
                $lookup: {
                    from: 'medias',
                    localField: 'media',
                    foreignField: '_id',
                    as: 'media'
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    slug: 1,
                    mrp: 1,
                    sellingPrice: 1,
                    discountPercentage: 1,
                    discountType: 1,
                    discountValue: 1,
                    discountStartsAt: 1,
                    discountEndsAt: 1,
                    media: {
                        _id: 1,
                        secure_url: 1,
                        alt: 1,
                    },
                    variants: {
                        color: 1,
                        size: 1,
                        optionValues: 1,
                        priceOverride: 1,
                        mrp: 1,
                        sellingPrice: 1,
                        discountPercentage: 1,
                        discountType: 1,
                        discountValue: 1,
                        discountStartsAt: 1,
                        discountEndsAt: 1,
                    }

                }
            }


        ]);

// check if more data exists
        let nextPage = null;
        if (products.length > limit) {
            nextPage = page + 1;
            products.pop(); // remove extra item
        }

const pricedProducts = products.map((product) => ({
    ...product,
    ...(product.discountType ? calculateProductPrice(product) : {}),
    variants: product.variants.map((variant) => ({
        ...variant,
        ...getEffectiveVariantPrice(product, variant),
    })),
}))

return response(true, 200, 'Product data found.', { products: pricedProducts, nextPage });


    } catch (error) {
        return catchError(error)
    }
}