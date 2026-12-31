import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import OrderModel from '@/models/Order.model'
import CourierCompany from '@/models/CourierCompany.model'
import CourierShipment from '@/models/CourierShipment.model'
import CourierRider from '@/models/CourierRider.model'

const statuses = ['pending', 'dispatched', 'in_transit', 'delivered', 'returned', 'cancelled']
const money = (value) => value === '' || value === null || value === undefined ? null : Math.round(Number(value) * 100) / 100
export async function GET() {
  try { const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB(); const [data, companies, orders, riders] = await Promise.all([CourierShipment.find().sort({ updatedAt: -1 }).limit(500).populate('courierCompany', 'name').populate('rider', 'name phone').populate('order', 'firstName lastName phone address apartment street city state country pincode dispatchDate deliveryDate').lean(), CourierCompany.find({ active: true }).sort({ name: 1 }).lean(), OrderModel.find({ deletedAt: null }).select('order_id firstName lastName phone address apartment street city state country pincode totalAmount deliveryCharges dispatchDate deliveryDate').sort({ createdAt: -1 }).limit(300).lean(), CourierRider.find({ active: true }).sort({ name: 1 }).lean()]); return NextResponse.json({ success: true, data: { shipments: data, companies, orders, riders } }) } catch (error) { return catchError(error) }
}
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB()
    const body = await request.json(); if (!mongoose.isValidObjectId(body.order)) return NextResponse.json({ success: false, message: 'Select a valid order.' }, { status: 400 }); const order = await OrderModel.findOne({ _id: body.order, deletedAt: null }).select('_id order_id totalAmount deliveryCharges dispatchDate deliveryDate').lean()
    if (!order) return NextResponse.json({ success: false, message: 'Order not found.' }, { status: 404 })
    if (body.courierCompany && !await CourierCompany.exists({ _id: body.courierCompany, active: true })) return NextResponse.json({ success: false, message: 'Select an active courier company.' }, { status: 400 })
    let rider = null
    if (body.rider) { rider = await CourierRider.findOne({ _id: body.rider, active: true }).lean(); if (!rider) return NextResponse.json({ success: false, message: 'Select an active rider.' }, { status: 400 }) }
    if (await CourierShipment.exists({ order: order._id, remittance: { $ne: null } })) return NextResponse.json({ success: false, message: 'This shipment is already reconciled in a courier remittance.' }, { status: 409 })
    if (!statuses.includes(body.status || 'pending')) return NextResponse.json({ success: false, message: 'Invalid shipment status.' }, { status: 400 })
    const fields = ['codAmount', 'customerDeliveryCharge', 'courierFee', 'courierFeePaid', 'deliveryChargeCollected']
    const amounts = Object.fromEntries(fields.map((key) => [key, money(body[key])]))
    if (Object.values(amounts).some((value) => value !== null && (!Number.isFinite(value) || value < 0))) return NextResponse.json({ success: false, message: 'Shipment amounts must be non-negative numbers.' }, { status: 400 })
    const data = await CourierShipment.findOneAndUpdate({ order: order._id }, { $set: { order: order._id, orderId: order.order_id, courierCompany: body.courierCompany || null, rider: rider?._id || null, riderName: rider?.name || '', riderPhone: rider?.phone || '', trackingNumber: String(body.trackingNumber || '').slice(0, 120), dispatchDate: body.dispatchDate ? new Date(body.dispatchDate) : order.dispatchDate || null, deliveryDate: body.deliveryDate ? new Date(body.deliveryDate) : order.deliveryDate || null, status: body.status || 'pending', codAmount: amounts.codAmount ?? Number(order.totalAmount || 0), customerDeliveryCharge: amounts.customerDeliveryCharge ?? 0, courierFee: amounts.courierFee, courierFeePaid: amounts.courierFeePaid ?? 0, deliveryChargeCollected: amounts.deliveryChargeCollected ?? 0, notes: String(body.notes || '').slice(0, 2000), deliveryInstructions: String(body.deliveryInstructions || '').slice(0, 1000), updatedBy: auth.userId }, $setOnInsert: { createdBy: auth.userId } }, { upsert: true, new: true, runValidators: true })
    return NextResponse.json({ success: true, message: 'Shipment saved.', data }, { status: 200 })
  } catch (error) { return catchError(error) }
}
