import mongoose from 'mongoose'

const cashbookTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['Customer Payment Received', 'Courier Remittance Received', 'Expense Paid', 'Supplier Payment', 'Refund Issued', 'Bank Transfer', 'Account Adjustment', 'Opening Balance'], required: true },
  date: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0.01 },
  direction: { type: String, enum: ['inflow', 'outflow'], required: true },
  account: { type: String, enum: ['Cash', 'Bank Account', 'Digital Wallet', 'Other'], required: true },
  source: { type: String, trim: true, default: '' },
  reference: { type: String, trim: true, default: '' },
  relatedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  relatedPayment: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTransaction', default: null },
  relatedExpense: { type: mongoose.Schema.Types.ObjectId, ref: 'Expense', default: null },
  relatedRemittance: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierRemittance', default: null },
  notes: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })
cashbookTransactionSchema.index({ date: -1, account: 1 })
cashbookTransactionSchema.index({ relatedPayment: 1 }, { unique: true, partialFilterExpression: { relatedPayment: { $type: 'objectId' } } })
export default mongoose.models.CashbookTransaction || mongoose.model('CashbookTransaction', cashbookTransactionSchema)
