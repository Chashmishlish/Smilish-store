import mongoose from 'mongoose'

const productCostHistorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant', default: null, index: true },
  unitCost: { type: Number, required: true, min: 0 },
  supplier: { type: String, trim: true, maxlength: 160, default: '' },
  effectiveAt: { type: Date, required: true },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })
productCostHistorySchema.index({ product: 1, variant: 1, effectiveAt: -1 })
export default mongoose.models.ProductCostHistory || mongoose.model('ProductCostHistory', productCostHistorySchema)
