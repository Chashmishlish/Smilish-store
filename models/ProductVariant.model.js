import mongoose from "mongoose";
import './Media.model.js'
import './Product.model.js'

const ProductVariantSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    color:{
        type: String,
        trim: true,
    },
    size:{
        type: String,
        trim: true,
    },
    optionValues: [{
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true },
        value: { type: String, required: true, trim: true },
    }],
    priceOverride: {
        type: Boolean,
    },
    mrp:{
        type: Number,
    },
    sellingPrice:{
        type: Number,
        required: true,
    },
    purchaseCost: { type: Number, min: 0, default: null },
    purchaseSupplier: { type: String, trim: true, default: '' },
    // null means this legacy variant has not been inventory-tracked yet.
    stock: { type: Number, min: 0, default: null },
    discountPercentage:{
        type: Number,
    },
    discountType: {
        type: String,
        enum: ['none', 'percentage', 'fixed', 'manual'],
    },
    discountValue: {
        type: Number,
        min: 0,
    },
    discountStartsAt: {
        type: Date,
    },
    discountEndsAt: {
        type: Date,
    },
    status: {
        type: String,
        enum: ['draft', 'published', 'archived'],
    },
    sku:{
        type: String,
        required: true,
        unique: true
    },
    media:[
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Media',
            required: true
        }
    ],
    
    deletedAt:{
        type: Date,
        default: null, 
        index: true
    },
    
}, { timestamps: true })
const ProductVariantModel = mongoose.models.ProductVariant || mongoose.model( 'ProductVariant', ProductVariantSchema, 'productvariants')

export default ProductVariantModel
