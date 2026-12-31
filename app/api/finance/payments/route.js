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
    const body = await request.json()
    const amount = Math.round(Number(body.amount) * 100) / 100
    const date = new Date(body.date)
    if (!mongoose.isValidObjectId(body.order) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(date.valueOf()) || !methods.includes(body.method)) return NextResponse.json({ success: false, message: 'Enter a valid order, positive amount, payment date, and method.' }, { status: 400 })
    const order = await OrderModel.findOne({ _id: body.order, deletedAt: null }).select('order_id totalAmount').lean()
    if (!order) return NextResponse.json({ success: false, message: 'Order not found.' }, { status: 404 })
    const reserved = await OrderModel.findOneAndUpdate({ _id: order._id, deletedAt: null, $expr: { $gte: [{ $subtract: ['$totalAmount', { $ifNull: ['$amountPaid', 0] }] }, amount] } }, { $inc: { amountPaid: amount } }, { new: true })
    if (!reserved) {
      const fresh = await OrderModel.findById(order._id).select('totalAmount amountPaid').lean()
      const remaining = Math.max(0, Number(fresh?.totalAmount || 0) - Number(fresh?.amountPaid || 0))
      return NextResponse.json({ success: false, message: `Amount exceeds the remaining balance of Rs ${remaining.toLocaleString('en-PK')}.` }, { status: 400 })
    }
    let payment
    try {
      payment = await PaymentTransaction.create({ order: order._id, orderId: order.order_id, amount, method: body.method, date, reference: String(body.reference || '').slice(0, 160), notes: String(body.notes || '').slice(0, 1000), provider: body.provider || null, createdBy: auth.userId })
    const account = body.method === 'Bank Transfer' || body.method === 'Card Payment' || body.method === 'Online Payment' ? 'Bank Account' : body.method === 'Digital Wallet' ? 'Digital Wallet' : body.method === 'Cash' || body.method === 'Cash on Delivery' ? 'Cash' : 'Other'
    await CashbookTransaction.create({ type: 'Customer Payment Received', date, amount, direction: 'inflow', account, source: `Order ${order.order_id}`, reference: String(body.reference || ''), relatedOrder: order._id, relatedPayment: payment._id, notes: String(body.notes || ''), createdBy: auth.userId })
    const paymentStatus = reserved.refundedAmount > 0 ? 'Partially Refunded' : reserved.amountPaid >= reserved.totalAmount ? 'Paid' : 'Partially Paid'
    await OrderModel.updateOne({ _id: order._id }, { $set: { paymentStatus } })
    } catch (error) {
      if (payment?._id) { await CashbookTransaction.deleteOne({ relatedPayment: payment._id }); await PaymentTransaction.deleteOne({ _id: payment._id }) }
      await OrderModel.updateOne({ _id: order._id }, { $inc: { amountPaid: -amount }, $set: { paymentStatus: reserved.amountPaid > amount ? 'Partially Paid' : 'Unpaid' } })
      throw error
    }
    return NextResponse.json({ success: true, message: 'Payment recorded.', data: payment }, { status: 201 })
  } catch (error) { return catchError(error) }
}
