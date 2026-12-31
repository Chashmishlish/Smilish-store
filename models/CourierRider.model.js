import mongoose from 'mongoose'

const courierRiderSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, trim: true, maxlength: 40 },
  courierCompany: { type: mongoose.Schema.Types.ObjectId, ref: 'CourierCompany', default: null },
  active: { type: Boolean, default: true },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true })
courierRiderSchema.index({ name: 1, phone: 1 }, { unique: true })
export default mongoose.models.CourierRider || mongoose.model('CourierRider', courierRiderSchema)
