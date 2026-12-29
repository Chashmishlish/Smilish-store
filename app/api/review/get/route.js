import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import ReviewModel from '@/models/Review.model'
import mongoose from 'mongoose'

export async function GET(request) {
  try {
    await connectDB()
    const params = request.nextUrl.searchParams
    const productId = params.get('productId')
    if (!mongoose.Types.ObjectId.isValid(productId || '')) return response(false, 400, 'Product id is invalid.')

    const page = Math.max(0, Number.parseInt(params.get('page') || '0', 10) || 0)
    const limit = 5
    const match = { product: productId, deletedAt: null }
    const reviewData = await ReviewModel.find(match)
      .sort({ createdAt: -1 })
      .skip(page * limit)
      .limit(limit + 1)
      .populate('user', 'name avatar')
      .populate('images', 'secure_url alt')
      .lean()

    const hasMore = reviewData.length > limit
    const reviews = reviewData.slice(0, limit).map((review) => ({
      _id: review._id,
      reviewedBy: review.user?.name || 'Customer',
      avatar: review.user?.avatar,
      rating: review.rating,
      title: review.title,
      review: review.review,
      images: review.images || [],
      verifiedPurchase: Boolean(review.verifiedPurchase),
      createdAt: review.createdAt,
    }))
    const totalReview = await ReviewModel.countDocuments(match)

    return response(true, 200, 'Review data.', {
      reviews,
      nextPage: hasMore ? page + 1 : null,
      totalReview,
    })
  } catch (error) {
    return catchError(error)
  }
}
