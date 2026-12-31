import mongoose from 'mongoose'

const courierCompanySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  contactName: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, lowercase: true, default: '' },
  accountInformation: { type: String, trim: true, default: '' },
  serviceChargePercent: { type: Number, min: 0, max: 100, default: 0 },
  notes: { type: String, trim: true, default: '' },
  active: { type: Boolean, default: true },
  integrationProvider: { type: String, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })
courierCompanySchema.index({ name: 1 }, { unique: true })
if (mongoose.models.CourierCompany && !mongoose.models.CourierCompany.schema.path('serviceChargePercent')) delete mongoose.models.CourierCompany
export default mongoose.models.CourierCompany || mongoose.model('CourierCompany', courierCompanySchema)
