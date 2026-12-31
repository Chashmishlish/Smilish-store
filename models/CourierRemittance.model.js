import mongoose from 'mongoose'

const courierRemittanceSchema = new mongoose.Schema({
  courierCompany: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierCompany', required: true },
  allocations: [{ shipment: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierShipment', required: true }, orderId: { type: String, required: true }, codAmount: { type: Number, min: 0, default: 0 }, serviceChargeAmount: { type: Number, min: 0, default: 0 }, expectedAmount: { type: Number, min: 0, required: true }, receivedAmount: { type: Number, min: 0, default: 0 } }],
  expectedAmount: { type: Number, min: 0, required: true },
  amountReceived: { type: Number, min: 0, default: 0 },
  deductions: { type: Number, min: 0, default: 0 },
  serviceChargePercent: { type: Number, min: 0, max: 100, default: 0 },
  serviceChargeAmount: { type: Number, min: 0, default: 0 },
  date: { type: Date, required: true },
  reference: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['pending', 'partially_received', 'received'], default: 'pending' },
  notes: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })
courierRemittanceSchema.index({ courierCompany: 1, date: -1 })
if (mongoose.models.CourierRemittance && !mongoose.models.CourierRemittance.schema.path('serviceChargePercent')) delete mongoose.models.CourierRemittance
export default mongoose.models.CourierRemittance || mongoose.model('CourierRemittance', courierRemittanceSchema)
