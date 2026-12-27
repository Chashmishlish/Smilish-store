import mongoose from 'mongoose'

const newsletterSubscriberSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  status: {
    type: String,
    enum: ['subscribed', 'unsubscribed'],
    default: 'subscribed',
    required: true,
    index: true,
  },
  consentAt: {
    type: Date,
    required: true,
  },
  subscribedAt: {
    type: Date,
    required: true,
  },
  unsubscribedAt: {
    type: Date,
    default: null,
  },
  unsubscribeTokenHash: {
    type: String,
    required: true,
    unique: true,
    select: false,
  },
}, { timestamps: true })

const NewsletterSubscriberModel = mongoose.models.NewsletterSubscriber
  || mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema, 'newslettersubscribers')

export default NewsletterSubscriberModel
