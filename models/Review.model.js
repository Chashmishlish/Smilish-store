import mongoose from "mongoose";
import './Media.model.js'
import './Order.model.js'
import './Product.model.js'
import './user.model.js'

const reviewSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null,
    },
    verifiedPurchase: {
        type: Boolean,
        default: false,
        index: true,
    },
    rating: {
        type: Number,
        required: true,
    },
   
    title: {
        type: String,
        default: '',
    },
    review: {
        type: String,
        default: '',
    },
    images: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
    }],
    deletedAt:{
        type: Date,
        default: null,
        index: true
    },
}, { timestamps: true })

reviewSchema.index(
    { product: 1, user: 1 },
    { unique: true, partialFilterExpression: { verifiedPurchase: true, deletedAt: null } }
)


const cachedReviewModel = mongoose.models.Review
if (cachedReviewModel) {
    const newPaths = Object.fromEntries(
        Object.entries(reviewSchema.obj).filter(([path]) => !cachedReviewModel.schema.path(path))
    )
    if (Object.keys(newPaths).length) cachedReviewModel.schema.add(newPaths)
}

const ReviewModel = cachedReviewModel || mongoose.model('Review', reviewSchema, 'reviews')
export default ReviewModel
