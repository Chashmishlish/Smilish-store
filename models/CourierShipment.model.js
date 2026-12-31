import mongoose from 'mongoose'

const courierShipmentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  orderId: { type: String, required: true, index: true },
  courierCompany: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierCompany', default: null },
  remittance: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierRemittance', default: null, index: true },
  rider: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierRider', default: null },
  riderName: { type: String, trim: true, default: '' },
  riderPhone: { type: String, trim: true, default: '' },
  trackingNumber: { type: String, trim: true, default: '' },
  dispatchDate: Date,
  deliveryDate: Date,
  status: { type: String, enum: ['pending', 'dispatched', 'in_transit', 'delivered', 'returned', 'cancelled'], default: 'pending' },
  codAmount: { type: Number, min: 0, default: 0 },
  customerDeliveryCharge: { type: Number, min: 0, default: 0 },
  courierFee: { type: Number, min: 0, default: null },
  courierFeePaid: { type: Number, min: 0, default: 0 },
  deliveryChargeCollected: { type: Number, min: 0, default: 0 },
  notes: { type: String, trim: true, default: '' },
  deliveryInstructions: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })
courierShipmentSchema.index({ courierCompany: 1, status: 1 })
// Next.js hot reload can keep an older compiled model in Mongoose's cache.
// Drop that stale model when the rider field was added so populate works with
// the current schema without requiring `strictPopulate: false`.
if (mongoose.models.CourierShipment && !mongoose.models.CourierShipment.schema.path('rider')) {
  delete mongoose.models.CourierShipment
}
export default mongoose.models.CourierShipment || mongoose.model('CourierShipment', courierShipmentSchema)
