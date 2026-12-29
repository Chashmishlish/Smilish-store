// 'use server'
import mongoose from "mongoose";
import bcrypt from 'bcryptjs'
const userSchema = new mongoose.Schema({
    role:{
        type: String,
        required: true,
        enum: ['user', 'admin'],
        default: 'user'
    },
    name:{
        type: String,
        required: true,
        trim: true
    },
    email:{
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    password:{
        type: String,
        required: true,
        trim: true,
        select: false
    },
    avatar:{
        url: {
            type: String,
            trim: true
        },
        public_id: {
            type: String,
            trim: true
        }
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    phone:{
        type: String,
        trim: true
    },
    address:{
        type: String,
        trim: true
    },
    checkoutDetails: {
        firstName: { type: String, trim: true, default: '' },
        lastName: { type: String, trim: true, default: '' },
        phone: { type: String, trim: true, default: '' },
        altPhone: { type: String, trim: true, default: '' },
        address: { type: String, trim: true, default: '' },
        apartment: { type: String, trim: true, default: '' },
        street: { type: String, trim: true, default: '' },
        country: { type: String, trim: true, default: '' },
        state: { type: String, trim: true, default: '' },
        city: { type: String, trim: true, default: '' },
        pincode: { type: String, trim: true, default: '' },
        landmark: { type: String, trim: true, default: '' },
    },
    deletedAt:{
        type: Date,
        default: null,
        index: true
    },
}, { timestamps: true })


userSchema.pre('save', async function (next){
    if(!this.isModified('password')) return next()
    this.password = await bcrypt.hash(this.password, 10)
    next();
})


userSchema.methods = {
    comparePassword: async function (password){
        return await bcrypt.compare(password, this.password)
    }
}

const cachedUserModel = mongoose.models.User
if (cachedUserModel && !cachedUserModel.schema.path('checkoutDetails')) {
    cachedUserModel.schema.add({ checkoutDetails: userSchema.obj.checkoutDetails })
}

const UserModel = cachedUserModel || mongoose.model('User', userSchema, 'users')
export default UserModel

