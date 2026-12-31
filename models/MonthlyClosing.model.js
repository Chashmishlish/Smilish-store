import mongoose from 'mongoose'

const monthlyClosingSchema = new mongoose.Schema({
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true, min: 2000, max: 9999 },
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },
  openingBalance: { type: Number, required: true },
  totalSales: { type: Number, required: true },
  totalOrders: { type: Number, required: true },
  totalItemsSold: { type: Number, required: true },
  totalProductCosts: { type: Number, default: null },
  totalPaymentsReceived: { type: Number, required: true },
  pendingCollections: { type: Number, required: true },
  courierRemittances: { type: Number, required: true },
  deliveryCharges: { type: Number, required: true },
  totalExpenses: { type: Number, required: true },
  grossProfit: { type: Number, default: null },
  netProfit: { type: Number, default: null },
  closingCashBalance: { type: Number, required: true },
  status: { type: String, enum: ['closed'], default: 'closed' },
  closedAt: { type: Date, default: Date.now },
  closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })
monthlyClosingSchema.index({ year: 1, month: 1 }, { unique: true })
export default mongoose.models.MonthlyClosing || mongoose.model('MonthlyClosing', monthlyClosingSchema)
