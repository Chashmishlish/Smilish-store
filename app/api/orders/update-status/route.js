import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import OrderModel from "@/models/Order.model";
import sendMail from "@/lib/sendMail";
import { notifyCustomerOfOrderStatus } from "@/lib/orderNotifications";
import PaymentTransaction from '@/models/PaymentTransaction.model'

export async function PUT(request) {
    try {
          const auth = await isAuthenticated('admin')
                if (!auth.isAuth) {
                    return response(false, 403, 'Unauthorized.')
                }
        await connectDB()
        const {_id, status, dispatchDate, deliveryDate} = await request.json()

        if (!_id || (!status && dispatchDate === undefined && deliveryDate === undefined)) {
            return response(false, 400, 'Order id and an update are required.')
        }

        const dateUpdates = {}
        for (const [field, value] of [['dispatchDate', dispatchDate], ['deliveryDate', deliveryDate]]) {
            if (value === undefined) continue
            if (value === null || value === '') { dateUpdates[field] = null; continue }
            const parsed = new Date(value)
            if (!Number.isFinite(parsed.valueOf())) return response(false, 400, `Invalid ${field}.`)
            dateUpdates[field] = parsed
        }

        const orderData = await OrderModel.findById(_id)

        if (!orderData) {
            return response(false, 404, 'Order not found.')
        }

        if (!status) {
            Object.assign(orderData, dateUpdates)
            await orderData.save()
            return response(true, 200, 'Order delivery dates updated successfully.', orderData)
        }

                const oldStatus = orderData.status
                const oldDispatchDate = orderData.dispatchDate || null
                const oldDeliveryDate = orderData.deliveryDate || null
                if (status === 'shipped' && !orderData.dispatchDate && dateUpdates.dispatchDate === undefined) dateUpdates.dispatchDate = new Date()
                if (status === 'delivered' && !orderData.deliveryDate && dateUpdates.deliveryDate === undefined) dateUpdates.deliveryDate = new Date()
                Object.assign(orderData, dateUpdates)
                let autoCodPayment = null
                if (status === 'delivered' && oldStatus !== 'delivered' && String(orderData.paymentMethod).toLowerCase().includes('cash')) {
                    const oldAmountPaid = Number(orderData.amountPaid || 0)
                    const oldPaymentStatus = orderData.paymentStatus || 'Unpaid'
                    const receivedAmount = Math.round((Number(orderData.totalAmount) - oldAmountPaid) * 100) / 100
                    if (receivedAmount > 0) {
                        const deliveryMarkedAt = new Date()
                        const paidOrder = await OrderModel.findOneAndUpdate({ _id: orderData._id, status: oldStatus, $expr: { $and: [{ $eq: [{ $ifNull: ['$amountPaid', 0] }, oldAmountPaid] }, { $eq: [{ $ifNull: ['$paymentStatus', 'Unpaid'] }, oldPaymentStatus] }] } }, { $set: { ...dateUpdates, status, amountPaid: Number(orderData.totalAmount), paymentStatus: 'Paid', codAutoPaidOnDeliveryAt: deliveryMarkedAt } }, { new: true })
                        if (!paidOrder) return response(false, 409, 'Order changed while updating payment. Refresh and try again.')
                        try {
                            autoCodPayment = await PaymentTransaction.create({ order: orderData._id, orderId: orderData.order_id, kind: 'payment', amount: receivedAmount, method: orderData.paymentMethod, status: 'Paid', settlementStatus: 'pending', date: deliveryMarkedAt, reference: `COD delivery ${orderData.order_id}`, notes: 'Automatically recorded when the COD order was marked delivered. Courier remittance is tracked separately.', createdBy: auth.userId })
                        } catch (error) {
                            await OrderModel.updateOne({ _id: orderData._id, codAutoPaidOnDeliveryAt: deliveryMarkedAt }, { $set: { status: oldStatus, amountPaid: oldAmountPaid, paymentStatus: oldPaymentStatus, dispatchDate: oldDispatchDate, deliveryDate: oldDeliveryDate }, $unset: { codAutoPaidOnDeliveryAt: 1 } })
                            throw error
                        }
                        Object.assign(orderData, paidOrder.toObject())
                    } else {
                        orderData.status = status
                        await orderData.save()
                    }
                } else {
                    orderData.status = status
                    await orderData.save()
                }

                if (oldStatus !== status) {
                    try {
                        await notifyCustomerOfOrderStatus(orderData, status)
                    } catch (notificationError) {
                        console.error('Customer order notification failed:', notificationError?.message)
                    }
                }

                // Send status update email to user (fire-and-forget)
                try {
                        const subject = `Your order ${orderData.order_id} is now ${status}`
                        const html = `
                            <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111">
                                <h2 style="margin:0 0 8px 0">Order Status Updated</h2>
                                <p style="margin:0 0 12px 0">Hello ${orderData.firstName || ''},</p>
                                <p style="margin:0 0 12px 0">Your order <strong>${orderData.order_id}</strong> status has changed from <strong style="text-transform:capitalize">${oldStatus}</strong> to <strong style="text-transform:capitalize">${status}</strong>.</p>
                                <p style="margin:0 0 12px 0">You can view your order details here: <a href="${process.env.NEXT_PUBLIC_BASE_URL}/order-details/${orderData.order_id}">View Order</a></p>
                                ${orderData.couponCode ? `<p style="margin:0 0 12px 0">Coupon used: <strong>${orderData.couponCode}</strong> (saved ${Number(orderData.couponDiscountAmount||0).toLocaleString('en-PK',{style:'currency',currency:'PKR'})})</p>` : ''}
                                <p style="margin-top:16px">Thanks for shopping with us!</p>
                            </div>
                        `
                        await sendMail(subject, orderData.email, html)
                } catch (e) {
                        console.log('Order status email failed:', e?.message)
                }

        return response(true, 200, 'Order status updated successfully.', orderData)


    } catch (error) {
        return catchError(error)
    }
}
