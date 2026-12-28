import { isAuthenticated } from "@/lib/authentication"
import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import ProductModel from "@/models/Product.model"
import ProductVariantModel from "@/models/ProductVariant.model"
import { encode } from "entities"
import { productInputSchema } from "@/lib/productSchemas"
import { calculateProductPrice } from "@/lib/productPricing"
import MediaModel from "@/models/Media.model"
import SizeChartModel from "@/models/SizeChart.model"
import ProductTypeModel from "@/models/ProductType.model"

export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) {
      return response(false, 403, 'Unauthorized.')
    }

    const payload = await request.json()

    const validate = productInputSchema.safeParse(payload)
    if (!validate.success) {
      return response(false, 400, 'Invalid or missing field.', validate.error)
    }

    const productData = validate.data
    if (productData.status === 'published') {
      return response(false, 409, 'Save the product as a draft, add its variants, then publish it.')
    }

    await connectDB()
    const managedType = await ProductTypeModel.exists({
      slug: productData.productType,
      status: 'published',
      isVisible: true,
      deletedAt: null,
    })
    if (!managedType) {
      return response(false, 400, 'Choose a published, visible product type.')
    }

    const mediaCount = await MediaModel.countDocuments({ _id: { $in: productData.media } })
    if (mediaCount !== productData.media.length) {
      return response(false, 400, 'One or more product images are unavailable.')
    }
    if (productData.sizeChart && !await SizeChartModel.exists({
      _id: productData.sizeChart,
      deletedAt: null,
      status: 'active',
    })) {
      return response(false, 400, 'The selected size chart is unavailable.')
    }
    if (await ProductModel.exists({ slug: productData.slug })) {
      return response(false, 409, 'This product slug is already in use.')
    }
    const price = calculateProductPrice(productData)

    const newProduct = new ProductModel({ 
      name: productData.name,
      slug: productData.slug,
      category: productData.category,
      ...price,
      productType: productData.productType,
      optionGroups: productData.optionGroups,
      sizeChart: productData.sizeChart || undefined,
      status: productData.status,
      media: productData.media,
      description: encode(productData.description)
    })

    await newProduct.save()
    return response(true, 201, 'Product added successfully.', { _id: newProduct._id })

  } catch (error) {
    return catchError(error)

  }
}