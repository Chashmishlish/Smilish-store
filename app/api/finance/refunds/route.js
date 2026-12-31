import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import OrderModel from '@/models/Order.model'
import PaymentTransaction from '@/models/PaymentTransaction.model'
import CashbookTransaction from '@/models/CashbookTransaction.model'

const methods = ['Cash on Delivery', 'Cash', 'Bank Transfer', 'Online Payment', 'Card Payment', 'Digital Wallet', 'Other']
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const body = await request.json(); const amount = Math.round(Number(body.amount) * 100) / 100; const date = new Date(body.date)
    if (!mongoose.isValidObjectId(body.order) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(date.valueOf()) || (body.method && !methods.includes(body.method))) return NextResponse.json({ success: false, message: 'Enter a valid order, refund amount, method, and date.' }, { status: 400 })
    const order = await OrderModel.findOne({ _id: body.order, deletedAt: null }).select('order_id totalAmount amountPaid refundedAmount').lean()
    if (!order) return NextResponse.json({ success: false, message: 'Order not found.' }, { status: 404 })
    const refundable = Math.round((Number(order.amountPaid || 0) - Number(order.refundedAmount || 0)) * 100) / 100
    if (amount > refundable) return NextResponse.json({ success: false, message: `Refund exceeds the refundable amount of Rs ${Math.max(0, refundable).toLocaleString('en-PK')}.` }, { status: 400 })
    const reserved = await OrderModel.findOneAndUpdate({ _id: order._id, $expr: { $gte: [{ $subtract: [{ $ifNull: ['$amountPaid', 0] }, { $ifNull: ['$refundedAmount', 0] }] }, amount] } }, { $inc: { refundedAmount: amount } }, { new: true })
    if (!reserved) return NextResponse.json({ success: false, message: 'Refundable balance changed. Refresh and retry.' }, { status: 409 })
    let refund
    try {
      refund = await PaymentTransaction.create({ order: order._id, orderId: order.order_id, kind: 'refund', amount, method: body.method || 'Other', status: Number(reserved.refundedAmount || 0) >= Number(reserved.amountPaid || 0) ? 'Refunded' : 'Partially Refunded', date, reference: String(body.reference || '').slice(0, 160), notes: String(body.notes || '').slice(0, 1000), createdBy: auth.userId })
      await CashbookTransaction.create({ type: 'Refund Issued', date, amount, direction: 'outflow', account: ['Cash', 'Bank Account', 'Digital Wallet', 'Other'].includes(body.account) ? body.account : 'Cash', source: `Order ${order.order_id}`, reference: String(body.reference || '').slice(0, 160), relatedOrder: order._id, relatedPayment: refund._id, notes: String(body.notes || '').slice(0, 1000), createdBy: auth.userId })
      const paymentStatus = reserved.refundedAmount >= reserved.amountPaid ? 'Refunded' : 'Partially Refunded'
      await OrderModel.updateOne({ _id: order._id }, { $set: { paymentStatus } })
    } catch (error) {
      if (refund?._id) { await CashbookTransaction.deleteOne({ relatedPayment: refund._id }); await PaymentTransaction.deleteOne({ _id: refund._id }) }
      await OrderModel.updateOne({ _id: order._id }, { $inc: { refundedAmount: -amount }, $set: { paymentStatus: reserved.refundedAmount - amount > 0 ? 'Partially Refunded' : Number(reserved.amountPaid || 0) > 0 ? 'Paid' : 'Unpaid' } })
      throw error
    }
    return NextResponse.json({ success: true, message: 'Refund recorded.', data: refund }, { status: 201 })
  } catch (error) { return catchError(error) }
}
