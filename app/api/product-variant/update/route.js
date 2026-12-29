import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductVariantModel from "@/models/ProductVariant.model";
import ProductModel from "@/models/Product.model";
import { variantInputSchema } from "@/lib/productSchemas";
import { calculateProductPrice, getEffectiveVariantPrice } from "@/lib/productPricing";
import MediaModel from "@/models/Media.model";

const getCombinationKey = (variant) => {
  const options = (variant.optionValues || [])
    .map((option) => [option.key.trim().toLowerCase(), option.value.trim().toLowerCase()])
    .sort(([left], [right]) => left.localeCompare(right))
  return options.length
    ? JSON.stringify(options)
    : JSON.stringify([variant.color?.trim().toLowerCase() || '', variant.size?.trim().toLowerCase() || ''])
}

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) {
      return response(false, 403, "Unauthorized.");
    }

    await connectDB();
    const payload = await request.json();

    const validate = variantInputSchema.safeParse({
      ...payload,
      priceOverride: payload.priceOverride ?? (payload.sellingPrice !== undefined),
    });
    if (!validate.success) {
      return response(false, 400, "Invalid or missing field.", validate.error);
    }

    const validatedData = validate.data;
    if (!validatedData._id) {
      return response(false, 400, "Variant ID is required.");
    }

    const getProductVariant = await ProductVariantModel.findOne({
      deletedAt: null,
      _id: validatedData._id,
    });
    if (!getProductVariant) {
      return response(false, 404, "Data not found.");
    }
    if (String(getProductVariant.product) !== validatedData.product) {
      return response(false, 409, "A variant cannot be moved to another product while editing.");
    }

    const product = await ProductModel.findOne({
      _id: validatedData.product,
      deletedAt: null,
      status: { $ne: 'archived' },
    }).lean()
    if (!product) {
      return response(false, 404, "Product not found.");
    }

    const productGroups = product.optionGroups || []
    const optionValues = validatedData.optionValues.map((option) => {
      const group = productGroups.find((item) => item.key === option.key)
      if (!group || !group.values.includes(option.value)) {
        throw new Error(`Invalid value for product option "${option.label}".`)
      }
      return { key: group.key, label: group.label, value: option.value }
    })
    if (productGroups.length && optionValues.length !== productGroups.length) {
      return response(false, 400, "Choose a value for every product option.")
    }

    const normalizedSku = validatedData.sku.trim().toUpperCase()
    const duplicateSku = await ProductVariantModel.exists({
      sku: { $regex: `^${normalizedSku.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      _id: { $ne: validatedData._id },
    })
    if (duplicateSku) {
      return response(false, 409, "SKU already exists.")
    }
    const combination = getCombinationKey({ ...validatedData, optionValues })
    const existingVariants = await ProductVariantModel.find({
      product: validatedData.product,
      deletedAt: null,
      _id: { $ne: validatedData._id },
    }).select('optionValues color size').lean()
    if (existingVariants.some((variant) => getCombinationKey(variant) === combination)) {
      return response(false, 409, "This option combination already exists for the product.")
    }
    const mediaCount = await MediaModel.countDocuments({ _id: { $in: validatedData.media } })
    if (mediaCount !== validatedData.media.length) {
      return response(false, 400, "One or more variant images are unavailable.")
    }

    const price = validatedData.priceOverride
      ? calculateProductPrice(validatedData)
      : getEffectiveVariantPrice(product, { priceOverride: false })

    const colorOption = optionValues.find((option) => option.key.toLowerCase() === 'color')
    const sizeOption = optionValues.find((option) => option.key.toLowerCase() === 'size')
    getProductVariant.product = validatedData.product;
    getProductVariant.sku = validatedData.sku.trim().toUpperCase();
    getProductVariant.color = colorOption?.value || validatedData.color || undefined;
    getProductVariant.size = sizeOption?.value || validatedData.size || undefined;
    getProductVariant.optionValues = optionValues;
    getProductVariant.priceOverride = validatedData.priceOverride;
    getProductVariant.mrp = price.mrp;
    getProductVariant.sellingPrice = price.sellingPrice;
    getProductVariant.discountPercentage = price.discountPercentage;
    getProductVariant.discountType = price.discountType;
    getProductVariant.discountValue = price.discountValue;
    getProductVariant.discountStartsAt = price.discountStartsAt;
    getProductVariant.discountEndsAt = price.discountEndsAt;
    getProductVariant.status = validatedData.status;
    getProductVariant.stock = validatedData.stock ?? null;
    getProductVariant.media = validatedData.media;
    await getProductVariant.save();

    return response(true, 200, "Product Variant Updated successfully.");
  } catch (error) {
    return catchError(error);
  }
}
