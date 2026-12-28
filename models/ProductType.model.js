import mongoose from "mongoose";

const productTypeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ["draft", "published", "archived"],
        default: "draft",
    },
    isVisible: {
        type: Boolean,
        default: true,
    },
    deletedAt: {
        type: Date,
        default: null,
        index: true,
    },
}, { timestamps: true });

const ProductTypeModel = mongoose.models.ProductType ||
    mongoose.model("ProductType", productTypeSchema, "producttypes");

export default ProductTypeModel;
