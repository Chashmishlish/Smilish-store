import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import { isAuthenticated } from '@/lib/authentication'
import OrderModel from '@/models/Order.model'

export async function GET() {
    try {
        const auth = await isAuthenticated('user')
        if (!auth.isAuth) return response(false, 401, 'Unauthorized.')

        await connectDB()
        const notifications = await OrderModel.find({
            user: new mongoose.Types.ObjectId(auth.userId),
            deletedAt: null,
        })
            .select('order_id status updatedAt createdAt')
            .sort({ updatedAt: -1 })
            .limit(5)
            .lean()

        return response(true, 200, 'Order notifications loaded.', notifications)
    } catch (error) {
        return catchError(error)
    }
}
