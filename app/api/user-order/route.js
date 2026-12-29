import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import mongoose from "mongoose";
import OrderModel from "@/models/Order.model";
import { claimGuestOrders } from '@/lib/claimGuestOrders'

export async function GET() {
  try {
    await connectDB()
    const auth = await isAuthenticated('user')
    if (!auth.isAuth) {
      return response(false, 401, 'Unauthorized')
    }

    const userId = new mongoose.Types.ObjectId(auth.userId)
    await claimGuestOrders(userId)

    const orders = await OrderModel.find({ user: userId, deletedAt: null })
      .sort({ createdAt: -1 })
      .populate('products.productId', 'name slug')
      .populate({ path: 'products.variantId', populate: { path: 'media' } })
      .lean()

    return response(true, 200, 'Order info.', orders)

  } catch (error) {
    return catchError(error)
  }
}
