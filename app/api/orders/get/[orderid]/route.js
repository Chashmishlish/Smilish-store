import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError } from "@/lib/helperFunction";
import { isPrivateOrderId } from "@/lib/orderTracking";
import OrderModel from "@/models/Order.model";

const orderResponse = (success, statusCode, message, data = {}) => NextResponse.json(
    { success, statusCode, message, data },
    { status: statusCode, headers: { "Cache-Control": "private, no-store" } }
)

export async function GET(_request, { params }) {
    try {
        await connectDB()
        const { orderid } = await params

        if (!orderid) {
            return orderResponse(false, 404, 'Order not found.')
        }

        const adminAuth = await isAuthenticated('admin')
        const query = { order_id: orderid }

        if (!adminAuth.isAuth && !isPrivateOrderId(orderid)) {
            const userAuth = await isAuthenticated('user')
            if (!userAuth.isAuth) {
                return orderResponse(false, 404, 'Order not found.')
            }
            query.user = userAuth.userId
        }

        if (!adminAuth.isAuth) {
            query.deletedAt = null
        }

        const orderQuery = OrderModel.findOne(query).populate('products.productId', 'name slug').populate({
            path: 'products.variantId',
            select: 'color size optionValues media',
            populate: { path: 'media', select: 'secure_url alt' }
        })

        if (!adminAuth.isAuth) {
            orderQuery.select('-user -products.unitCostSnapshot -amountPaid -refundedAmount -codAutoPaidOnDeliveryAt')
        }

        const orderData = await orderQuery.lean()

        if (!orderData) {
            return orderResponse(false, 404, 'Order not found.')
        }

        return orderResponse(true, 200, 'Order found.', orderData)

    } catch (error) {
        return catchError(error)
    }
}
