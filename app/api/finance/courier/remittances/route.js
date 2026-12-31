import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import CourierCompany from '@/models/CourierCompany.model'
import CourierShipment from '@/models/CourierShipment.model'
import CourierRemittance from '@/models/CourierRemittance.model'
import PaymentTransaction from '@/models/PaymentTransaction.model'
import CashbookTransaction from '@/models/CashbookTransaction.model'

export async function GET() {
  try { const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB(); const data = await CourierRemittance.find().sort({ date: -1 }).limit(500).populate('courierCompany', 'name serviceChargePercent').lean(); return NextResponse.json({ success: true, data }) } catch (error) { return catchError(error) }
}
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB()
    const body = await request.json(); const amountReceived = Math.round(Number(body.amountReceived) * 100) / 100; const deductions = Math.round(Number(body.deductions || 0) * 100) / 100; const date = new Date(body.date)
    if (!mongoose.isValidObjectId(body.courierCompany) || !Array.isArray(body.allocations) || !body.allocations.length || body.allocations.length > 100 || !Number.isFinite(amountReceived) || amountReceived < 0 || !Number.isFinite(deductions) || deductions < 0 || !Number.isFinite(date.valueOf())) return NextResponse.json({ success: false, message: 'Enter a courier, valid orders, non-negative amounts, and a remittance date.' }, { status: 400 })
    const courierCompany = await CourierCompany.findById(body.courierCompany).lean()
    if (!courierCompany) return NextResponse.json({ success: false, message: 'Courier company not found.' }, { status: 404 })
    const ids = body.allocations.map((item) => String(item.shipment || ''))
    if (new Set(ids).size !== ids.length || ids.some((id) => !mongoose.isValidObjectId(id))) return NextResponse.json({ success: false, message: 'Shipment allocations must be valid and unique.' }, { status: 400 })
    const shipments = await CourierShipment.find({ _id: { $in: ids }, courierCompany: body.courierCompany }).lean()
    if (shipments.length !== ids.length) return NextResponse.json({ success: false, message: 'Each shipment must belong to the selected courier.' }, { status: 400 })
    const alreadyAllocated = await CourierShipment.findOne({ _id: { $in: ids }, remittance: { $ne: null } }).select('_id').lean()
    if (alreadyAllocated) return NextResponse.json({ success: false, message: 'One or more shipments already belong to a remittance.' }, { status: 409 })
    const invalidAllocation = body.allocations.some((item) => { const received = Number(item.receivedAmount || 0); return !Number.isFinite(received) || received < 0 })
    if (invalidAllocation) return NextResponse.json({ success: false, message: 'Allocation amounts must be valid non-negative numbers.' }, { status: 400 })
    const serviceChargePercent = Number(courierCompany.serviceChargePercent || 0)
    const allocations = body.allocations.map((item) => { const shipment = shipments.find((row) => String(row._id) === String(item.shipment)); const codAmount = Math.round(Number(shipment.codAmount || 0) * 100) / 100; const serviceChargeAmount = Math.round(codAmount * serviceChargePercent) / 100; const expected = Math.max(0, Math.round((codAmount - serviceChargeAmount) * 100) / 100); const received = Math.round(Number(item.receivedAmount || 0) * 100) / 100; return { shipment: shipment._id, orderId: shipment.orderId, codAmount, serviceChargeAmount, expectedAmount: expected, receivedAmount: received } })
    if (allocations.some((item) => item.receivedAmount > item.expectedAmount)) return NextResponse.json({ success: false, message: 'Received amount cannot exceed the expected amount after courier service charge.' }, { status: 400 })
    const expectedAmount = allocations.reduce((sum, item) => sum + item.expectedAmount, 0)
    const serviceChargeAmount = allocations.reduce((sum, item) => sum + item.serviceChargeAmount, 0)
    if (amountReceived > expectedAmount) return NextResponse.json({ success: false, message: 'Received amount cannot exceed allocated expected amounts.' }, { status: 400 })
    const status = amountReceived === 0 ? 'pending' : amountReceived < expectedAmount ? 'partially_received' : 'received'
    const data = await CourierRemittance.create({ courierCompany: body.courierCompany, allocations, expectedAmount, amountReceived, deductions, serviceChargePercent, serviceChargeAmount, date, reference: String(body.reference || '').slice(0, 160), status, notes: String(body.notes || '').slice(0, 1000), createdBy: auth.userId })
    const reservation = await CourierShipment.updateMany({ _id: { $in: ids }, remittance: null }, { $set: { remittance: data._id } })
    if (reservation.modifiedCount !== ids.length) { await CourierRemittance.deleteOne({ _id: data._id }); return NextResponse.json({ success: false, message: 'A shipment was allocated to another remittance at the same time. Refresh and retry.' }, { status: 409 }) }
    try {
      if (amountReceived > 0) await CashbookTransaction.create({ type: 'Courier Remittance Received', date, amount: amountReceived, direction: 'inflow', account: 'Bank Account', source: `Courier remittance ${data._id}`, reference: data.reference, relatedRemittance: data._id, notes: data.notes, createdBy: auth.userId })
      for (const allocation of allocations) {
        if (allocation.receivedAmount + allocation.serviceChargeAmount >= allocation.codAmount) await PaymentTransaction.updateMany({ order: shipments.find((item) => String(item._id) === String(allocation.shipment))?.order, kind: 'payment', method: 'Cash on Delivery', settlementStatus: 'pending' }, { $set: { settlementStatus: 'settled', updatedBy: auth.userId } })
      }
    } catch (error) { await CourierShipment.updateMany({ _id: { $in: ids }, remittance: data._id }, { $set: { remittance: null } }); await CourierRemittance.deleteOne({ _id: data._id }); throw error }
    return NextResponse.json({ success: true, message: 'Courier remittance recorded.', data }, { status: 201 })
  } catch (error) { return catchError(error) }
}
