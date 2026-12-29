import cloudinary from '@/lib/cloudinary'
import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import MediaModel from '@/models/Media.model'
import OrderModel from '@/models/Order.model'
import ReviewModel from '@/models/Review.model'
import { z } from 'zod'
import { notifyAdminsOfReview } from '@/lib/orderNotifications'
import ProductModel from '@/models/Product.model'

const uploadedImageSchema = z.object({
  asset_id: z.string().min(1).max(160),
  public_id: z.string().min(1).max(240),
  secure_url: z.string().url().refine((value) => value.startsWith('https://')),
  path: z.string().optional(),
  thumbnail_url: z.string().url().optional(),
})

const reviewSchema = z.object({
  orderId: z.string().trim().min(1).max(100),
  productId: z.string().regex(/^[a-f\d]{24}$/i),
  rating: z.number().int().min(1).max(5),
  review: z.string().trim().max(1000).optional().default(''),
  images: z.array(uploadedImageSchema).max(5).default([]),
})

async function getOwnedDeliveredOrder(orderId, userId) {
  const order = await OrderModel.findOne({
    order_id: orderId,
    user: userId,
    deletedAt: null,
  }).select('_id status products').lean()

  if (!order) return { error: response(false, 404, 'This order is not available in your account.') }
  return { order }
}

export async function GET(request) {
  try {
    const auth = await isAuthenticated('user')
    if (!auth.isAuth) return response(false, 401, 'Sign in to review purchased products.')

    await connectDB()
    const orderId = request.nextUrl.searchParams.get('orderId')
    if (!orderId) return response(false, 400, 'Order number is required.')

    const result = await getOwnedDeliveredOrder(orderId, auth.userId)
    if (result.error) return result.error
    const { order } = result
    const productsById = new Map()
    for (const item of order.products || []) {
      const productId = String(item.productId)
      if (!productsById.has(productId)) productsById.set(productId, item.name || 'Purchased product')
    }

    const productIds = [...productsById.keys()]
    const reviews = await ReviewModel.find({
      user: auth.userId,
      product: { $in: productIds },
      verifiedPurchase: true,
      deletedAt: null,
    }).select('product rating review images').populate('images', 'secure_url alt').lean()
    const reviewsByProduct = new Map(reviews.map((review) => [String(review.product), review]))

    return response(true, 200, 'Purchased products loaded.', {
      canReview: order.status === 'delivered',
      items: productIds.map((productId) => ({
        productId,
        name: productsById.get(productId),
        review: reviewsByProduct.get(productId) || null,
      })),
    })
  } catch (error) {
    return catchError(error)
  }
}

export async function POST(request) {
  const uploadedPublicIds = []
  let savedMediaIds = []
  try {
    const auth = await isAuthenticated('user')
    if (!auth.isAuth) return response(false, 403, 'Sign in to submit a review.')

    const parsed = reviewSchema.safeParse(await request.json())
    if (!parsed.success) return response(false, 400, 'Check your rating, comment, and photos.')

    await connectDB()
    const { orderId, productId, rating, review, images } = parsed.data
    const result = await getOwnedDeliveredOrder(orderId, auth.userId)
    if (result.error) return result.error
    const order = result.order
    if (order.status !== 'delivered') return response(false, 409, 'You can review this product after its order is delivered.')

    const purchased = (order.products || []).some((item) => String(item.productId) === productId)
    if (!purchased) return response(false, 403, 'This product is not part of the selected order.')

    const existingReview = await ReviewModel.findOne({
      product: productId,
      user: auth.userId,
      verifiedPurchase: true,
      deletedAt: null,
    }).select('_id').lean()
    if (existingReview) return response(false, 409, 'You have already reviewed this product.')

    const mediaDocs = []
    for (const image of images) {
      // Keep track of this review-folder upload before validation so a rejected
      // upload can also be cleaned up instead of being left in Cloudinary.
      if (image.public_id.startsWith('reviews/')) uploadedPublicIds.push(image.public_id)
      const resource = await cloudinary.api.resource(image.public_id, { resource_type: 'image' })
      const resourceUrl = resource.secure_url || ''
      if (
        resource.resource_type !== 'image' ||
        !String(resource.public_id || '').startsWith('reviews/') ||
        resource.asset_id !== image.asset_id ||
        resourceUrl !== image.secure_url
      ) {
        if (uploadedPublicIds.length) await cloudinary.api.delete_resources(uploadedPublicIds).catch(() => {})
        return response(false, 400, 'One of the review photos could not be verified.')
      }
      mediaDocs.push({
        asset_id: resource.asset_id,
        public_id: resource.public_id,
        secure_url: resourceUrl,
        path: resource.public_id,
        thumbnail_url: resourceUrl,
        alt: 'Customer product review photo',
      })
    }

    const savedMedia = mediaDocs.length ? await MediaModel.insertMany(mediaDocs) : []
    savedMediaIds = savedMedia.map((media) => media._id)
    const savedReview = await ReviewModel.create({
      product: productId,
      user: auth.userId,
      order: order._id,
      verifiedPurchase: true,
      rating,
      title: '',
      review,
      images: savedMediaIds,
    })

    try {
      const product = await ProductModel.findById(productId).select('name').lean()
      await notifyAdminsOfReview({ ...savedReview.toObject(), productName: product?.name })
    } catch (notificationError) {
      console.error('Admin review notification failed:', notificationError?.message)
    }

    return response(true, 201, 'Thanks for sharing your product feedback.', {
      _id: savedReview._id,
      productId,
      rating,
      review,
      images: savedMedia.map((media) => ({ _id: media._id, secure_url: media.secure_url })),
    })
  } catch (error) {
    if (savedMediaIds.length) await MediaModel.deleteMany({ _id: { $in: savedMediaIds } }).catch(() => {})
    if (uploadedPublicIds.length) await cloudinary.api.delete_resources(uploadedPublicIds).catch(() => {})
    if (error?.code === 11000) return response(false, 409, 'You have already reviewed this product.')
    return catchError(error)
  }
}
