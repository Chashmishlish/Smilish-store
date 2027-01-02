import mongoose from "mongoose";
import './Media.model.js'

const sizeChartSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    type: {
        type: String,
        enum: ['image', 'measurements'],
        required: true,
    },
    media: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
    },
    columns: [{
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true },
    }],
    rows: [{
        values: [{ type: String, trim: true }],
    }],
    status: {
        type: String,
        enum: ['active', 'archived'],
        default: 'active',
    },
    deletedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

const SizeChartModel = mongoose.models.SizeChart || mongoose.model('SizeChart', sizeChartSchema, 'sizecharts');
export default SizeChartModel;
