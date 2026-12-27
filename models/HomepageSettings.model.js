import mongoose from 'mongoose'

const homepageSettingsSchema = new mongoose.Schema({
    key: {
        type: String,
        default: 'home',
        unique: true,
    },
    eyebrow: { type: String, default: 'The new season is here' },
    headline: { type: String, default: 'Find your kind of everyday.' },
    description: { type: String, default: 'Thoughtful fits, feel-good essentials, and the little details that make an outfit yours.' },
    buttonLabel: { type: String, default: 'Explore the collection' },
    buttonHref: { type: String, default: '/shop' },
    heroMedia: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
        default: null,
    },
}, { timestamps: true })

const HomepageSettingsModel = mongoose.models.HomepageSettings
    || mongoose.model('HomepageSettings', homepageSettingsSchema, 'homepagesettings')

export default HomepageSettingsModel
