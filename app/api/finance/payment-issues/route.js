import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import PaymentTransaction from '@/models/PaymentTransaction.model'
import OrderModel from '@/models/Order.model'
import CashbookTransaction from '@/models/CashbookTransaction.model'

export async function GET() {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const data = await PaymentTransaction.find({ kind: 'payment', $or: [{ settlementStatus: 'pending' }, { status: 'Pending Verification' }] }).sort({ date: -1 }).limit(500).populate('order', 'firstName lastName phone status paymentStatus totalAmount amountPaid').lean()
    return NextResponse.json({ success: true, data })
  } catch (error) { return catchError(error) }
}

export async function PATCH(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const body = await request.json(); const status = body.status
    if (!mongoose.isValidObjectId(body.transaction) || !['Payment Failed', 'Pending Verification', 'Paid'].includes(status)) return NextResponse.json({ success: false, message: 'Choose a transaction and a supported payment status.' }, { status: 400 })
    const existing = await PaymentTransaction.findOne({ _id: body.transaction, kind: 'payment', status: { $in: ['Paid', 'Pending Verification'] }, settlementStatus: 'pending' })
    if (!existing) return NextResponse.json({ success: false, message: 'This payment is no longer awaiting reconciliation.' }, { status: 409 })
    if (existing.status === status) return NextResponse.json({ success: false, message: 'That payment status is already set.' }, { status: 409 })
    if (await CashbookTransaction.exists({ relatedPayment: existing._id })) return NextResponse.json({ success: false, message: 'This payment already has a cashbook entry. Record a refund or adjustment instead.' }, { status: 409 })
    const order = await OrderModel.findById(existing.order).select('amountPaid refundedAmount totalAmount').lean()
    const amountToRemove = status !== 'Paid' && existing.status === 'Paid' ? Number(existing.amount) : 0
    const amountToAdd = status === 'Paid' && existing.status === 'Pending Verification' ? Number(existing.amount) : 0
    if (!order || Number(order.amountPaid || 0) < amountToRemove) return NextResponse.json({ success: false, message: 'Order payment totals need reconciliation before this change.' }, { status: 409 })
    const nextPaid = Math.round((Number(order.amountPaid || 0) - amountToRemove + amountToAdd) * 100) / 100
    const orderPaymentStatus = status === 'Pending Verification' && nextPaid <= 0 ? 'Pending Verification' : Number(order.refundedAmount || 0) > 0 ? 'Partially Refunded' : nextPaid <= 0 ? 'Unpaid' : nextPaid >= Number(order.totalAmount || 0) ? 'Paid' : 'Partially Paid'
    const changed = await PaymentTransaction.updateOne({ _id: existing._id, status: existing.status, settlementStatus: 'pending' }, { $set: { status, settlementStatus: status === 'Payment Failed' ? 'failed' : 'pending', updatedBy: auth.userId }, $push: { statusHistory: { status, reason: String(body.reason || '').slice(0, 500), changedBy: auth.userId, changedAt: new Date() } } })
    if (!changed.modifiedCount) return NextResponse.json({ success: false, message: 'Payment status changed in another session. Refresh and retry.' }, { status: 409 })
    try {
      const adjustment = amountToAdd - amountToRemove
      const orderUpdate = amountToRemove > 0 ? await OrderModel.updateOne({ _id: existing.order, amountPaid: { $gte: amountToRemove } }, { $inc: { amountPaid: adjustment }, $set: { paymentStatus: orderPaymentStatus } }) : await OrderModel.updateOne({ _id: existing.order }, { $inc: { amountPaid: adjustment }, $set: { paymentStatus: orderPaymentStatus } })
      if (!orderUpdate.matchedCount) {
        await PaymentTransaction.updateOne({ _id: existing._id, status }, { $set: { status: existing.status, settlementStatus: 'pending' }, $push: { statusHistory: { status: existing.status, reason: 'Automatic rollback after order payment conflict.', changedBy: auth.userId, changedAt: new Date() } } })
        return NextResponse.json({ success: false, message: 'Order payment total changed. Refresh and retry.' }, { status: 409 })
      }
    } catch (error) {
      await PaymentTransaction.updateOne({ _id: existing._id, status }, { $set: { status: existing.status, settlementStatus: 'pending' }, $push: { statusHistory: { status: existing.status, reason: 'Automatic rollback after order update error.', changedBy: auth.userId, changedAt: new Date() } } })
      throw error
    }
    return NextResponse.json({ success: true, message: status === 'Payment Failed' ? 'Payment marked unpaid. The delivery status was left unchanged.' : 'Payment marked as pending verification.', data: { transaction: existing._id, status, paymentStatus: orderPaymentStatus } })
  } catch (error) { return catchError(error) }
}
