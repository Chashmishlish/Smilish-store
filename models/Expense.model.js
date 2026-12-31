import mongoose from 'mongoose'

const expenseSchema = new mongoose.Schema({
  category: { type: String, enum: ['Product Purchasing', 'Packaging', 'Courier / Delivery', 'Marketing', 'Advertising', 'Website Maintenance', 'Salaries', 'Operational Expenses', 'Miscellaneous'], required: true },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  account: { type: String, enum: ['Cash', 'Bank Account', 'Digital Wallet', 'Other'], default: 'Cash' },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  receiptUrl: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })
expenseSchema.index({ date: -1, category: 1 })
export default mongoose.models.Expense || mongoose.model('Expense', expenseSchema)
