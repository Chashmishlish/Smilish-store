import { isAuthenticated } from "@/lib/authentication"
import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import ProductVariantModel from "@/models/ProductVariant.model"
import ProductModel from "@/models/Product.model"
import { variantInputSchema } from "@/lib/productSchemas"
import { calculateProductPrice, getEffectiveVariantPrice } from "@/lib/productPricing"
import MediaModel from "@/models/Media.model"

const normalizeVariant = (variant, product) => {
  const productGroups = product.optionGroups || []
  const optionValues = variant.optionValues.map((option) => {
    const group = productGroups.find((item) => item.key === option.key)
    if (!group || !group.values.includes(option.value)) {
      throw new Error(`Invalid value for product option "${option.label}".`)
    }
    return { key: group.key, label: group.label, value: option.value }
  })

  if (productGroups.length && optionValues.length !== productGroups.length) {
    throw new Error('Choose a value for every product option.')
  }

  const price = variant.priceOverride
    ? calculateProductPrice(variant)
    : getEffectiveVariantPrice(product, { priceOverride: false });

  const colorOption = optionValues.find((option) => option.key.toLowerCase() === 'color')
  const sizeOption = optionValues.find((option) => option.key.toLowerCase() === 'size')

  return {
    product: product._id,
    sku: variant.sku.trim().toUpperCase(),
    color: colorOption?.value || variant.color || undefined,
    size: sizeOption?.value || variant.size || undefined,
    optionValues,
    media: variant.media,
    priceOverride: variant.priceOverride,
    ...price,
    stock: variant.stock ?? null,
    status: variant.status,
  }
}

const getCombinationKey = (variant) => {
  const options = (variant.optionValues || [])
    .map((option) => [option.key.trim().toLowerCase(), option.value.trim().toLowerCase()])
    .sort(([left], [right]) => left.localeCompare(right))
  return options.length
    ? JSON.stringify(options)
    : JSON.stringify([variant.color?.trim().toLowerCase() || '', variant.size?.trim().toLowerCase() || ''])
}

export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) {
      return response(false, 403, 'Unauthorized.')
    }

    const payload = await request.json()

    const rawVariants = Array.isArray(payload?.variants) ? payload.variants : [payload]
    if (!rawVariants.length || rawVariants.length > 100) {
      return response(false, 400, 'Add between 1 and 100 variants at a time.')
    }

    const validate = variantInputSchema.array().safeParse(rawVariants.map((variant) => ({
      ...variant,
      priceOverride: variant.priceOverride ?? (variant.sellingPrice !== undefined),
    })))
    if (!validate.success) {
      return response(false, 400, 'Invalid or missing field.', validate.error)
    }

    const variants = validate.data
    await connectDB()
    const productIds = [...new Set(variants.map((variant) => variant.product))]
    if (productIds.length !== 1) {
      return response(false, 400, 'All variants in one save must belong to the same product.')
    }

    const product = await ProductModel.findOne({
      _id: productIds[0],
      deletedAt: null,
      status: { $ne: 'archived' },
    }).lean()
    if (!product) {
      return response(false, 404, 'Product not found.')
    }

    const skus = variants.map((variant) => variant.sku.trim().toUpperCase())
    if (new Set(skus).size !== skus.length) {
      return response(false, 409, 'Variant SKUs must be unique.')
    }
    const combinationKeys = variants.map(getCombinationKey)
    if (new Set(combinationKeys).size !== combinationKeys.length) {
      return response(false, 409, 'Each option combination must be unique.')
    }
    const existingSku = await ProductVariantModel.exists({
      $or: skus.map((sku) => ({ sku: { $regex: `^${sku.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } })),
    })
    if (existingSku) {
      return response(false, 409, 'One or more variant SKUs already exist.')
    }
    const existingVariants = await ProductVariantModel.find({ product: product._id, deletedAt: null })
      .select('optionValues color size').lean()
    const existingCombinations = new Set(existingVariants.map(getCombinationKey))
    if (combinationKeys.some((key) => existingCombinations.has(key))) {
      return response(false, 409, 'One or more option combinations already exist for this product.')
    }

    const normalized = variants.map((variant) => normalizeVariant(variant, product))
    const mediaIds = [...new Set(variants.flatMap((variant) => variant.media))]
    const mediaCount = await MediaModel.countDocuments({ _id: { $in: mediaIds } })
    if (mediaCount !== mediaIds.length) {
      return response(false, 400, 'One or more variant images are unavailable.')
    }
    const created = await ProductVariantModel.insertMany(normalized, { ordered: true })
    return response(true, 200, 'Product variants added successfully.', { count: created.length })

  } catch (error) {
    return catchError(error)

  }
}
