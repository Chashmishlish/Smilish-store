import mongoose from "mongoose";
import './Category.model.js'
import './Media.model.js'
import './SizeChart.model.js'

const productSchema = new mongoose.Schema({
    name:{
        type: String,
        required: true,
        trim: true,
    },
    slug:{
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    category:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },
    // subCategory:{
    //     type: String,
    //     ref: 'subCategory',
    //     required: false,
    // },
    mrp:{
        type: Number,
    },
    sellingPrice:{
        type: Number,
        required: true,
    },
    purchaseCost: { type: Number, min: 0, default: null },
    purchaseSupplier: { type: String, trim: true, default: '' },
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
    productType: {
        type: String,
        trim: true,
    },
    optionGroups: [{
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true },
        values: [{ type: String, required: true, trim: true }],
    }],
    sizeChart: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SizeChart',
    },
    status: {
        type: String,
        enum: ['draft', 'published', 'archived'],
    },
    media:[
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Media',
            required: true
        }
    ],
    
    description:{
        type: String,
        required: true
    },
    deletedAt:{
        type: Date,
        default: null, 
        index: true
    },
    
}, { timestamps: true })

productSchema.index({category: 1})
const ProductModel = mongoose.models.Product || mongoose.model( 'Product', productSchema, 'products')
export default ProductModel
