import mongoose from 'mongoose'

const paymentTransactionSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  orderId: { type: String, required: true, index: true },
  kind: { type: String, enum: ['payment', 'refund'], default: 'payment', index: true },
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ['Cash on Delivery', 'Cash', 'Bank Transfer', 'Online Payment', 'Card Payment', 'Digital Wallet', 'Other'], required: true },
  status: { type: String, enum: ['Paid', 'Payment Failed', 'Pending Verification', 'Refunded', 'Partially Refunded'], default: 'Paid' },
  date: { type: Date, required: true },
  reference: { type: String, trim: true, maxlength: 160, default: '' },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  provider: { type: String, default: null },
  gatewayTransactionId: { type: String, default: null },
  settlementStatus: { type: String, enum: ['pending', 'settled', 'failed'], default: 'settled' },
  statusHistory: [{ status: { type: String, required: true }, reason: { type: String, trim: true, default: '' }, changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, changedAt: { type: Date, default: Date.now } }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true })

paymentTransactionSchema.index({ order: 1, date: -1 })
export default mongoose.models.PaymentTransaction || mongoose.model('PaymentTransaction', paymentTransactionSchema)
