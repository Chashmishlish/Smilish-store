import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
    name:{
        type: String,
        required: true,
        unique: true,
    },
    slug:{
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    department: {
        type: String,
        enum: ['men', 'women', 'unisex'],
        default: 'unisex',
        index: true,
    },
    parentCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null,
        index: true,
    },
    image: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
        default: null,
    },
    isVisible: {
        type: Boolean,
        default: true,
        index: true,
    },
    sortOrder: {
        type: Number,
        default: 0,
        min: 0,
    },
    deletedAt:{
        type: Date,
        default: null, 
        index: true
    },
    
}, { timestamps: true })

categorySchema.index({ parentCategory: 1, deletedAt: 1, isVisible: 1, sortOrder: 1 })

const CategoryModel = mongoose.models.Category || mongoose.model('Category', categorySchema, 'categories')
export default CategoryModel