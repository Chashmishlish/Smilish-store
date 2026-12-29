import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  recipientType: { type: String, enum: ['user', 'admin'], required: true, index: true },
  type: { type: String, enum: ['order_placed', 'order_status', 'review_received', 'low_stock'], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  href: { type: String, required: true, trim: true, maxlength: 500 },
  eventKey: { type: String, required: true, trim: true, maxlength: 180 },
  readAt: { type: Date, default: null, index: true },
  metadata: {
    orderId: { type: String, default: '' },
    status: { type: String, default: '' },
    productId: { type: String, default: '' },
    variantId: { type: String, default: '' },
    stockRemaining: { type: Number, default: null },
  },
}, { timestamps: true })

notificationSchema.index({ recipient: 1, eventKey: 1 }, { unique: true })
notificationSchema.index({ recipient: 1, createdAt: -1 })

const cachedNotificationModel = mongoose.models.Notification
if (cachedNotificationModel) {
  const newPaths = Object.fromEntries(
    Object.entries(notificationSchema.obj).filter(([path]) => !cachedNotificationModel.schema.path(path))
  )
  if (Object.keys(newPaths).length) cachedNotificationModel.schema.add(newPaths)
  const metadataSchema = cachedNotificationModel.schema.path('metadata')?.schema
  if (metadataSchema && !metadataSchema.path('variantId')) {
    metadataSchema.add({
      variantId: { type: String, default: '' },
      stockRemaining: { type: Number, default: null },
    })
  }
}

const NotificationModel = cachedNotificationModel || mongoose.model('Notification', notificationSchema, 'notifications')
export default NotificationModel
