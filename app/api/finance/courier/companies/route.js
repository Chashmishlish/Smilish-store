import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import CourierCompany from '@/models/CourierCompany.model'

export async function GET() {
  try { const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB(); const data = await CourierCompany.find().sort({ name: 1 }).lean(); return NextResponse.json({ success: true, data }) } catch (error) { return catchError(error) }
}
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB()
    const body = await request.json(); const name = String(body.name || '').trim()
    if (name.length < 2 || name.length > 120) return NextResponse.json({ success: false, message: 'Company name must contain 2 to 120 characters.' }, { status: 400 })
    const serviceChargePercent = Number(body.serviceChargePercent || 0)
    if (!Number.isFinite(serviceChargePercent) || serviceChargePercent < 0 || serviceChargePercent > 100) return NextResponse.json({ success: false, message: 'Courier service charge must be between 0 and 100 percent.' }, { status: 400 })
    const data = await CourierCompany.create({ name, contactName: String(body.contactName || '').slice(0, 120), phone: String(body.phone || '').slice(0, 40), email: String(body.email || '').slice(0, 160), accountInformation: String(body.accountInformation || '').slice(0, 1000), serviceChargePercent, notes: String(body.notes || '').slice(0, 2000), active: body.active !== false, createdBy: auth.userId })
    return NextResponse.json({ success: true, message: 'Courier company saved.', data }, { status: 201 })
  } catch (error) { return catchError(error) }
}
export async function PATCH(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB()
    const body = await request.json(); const updates = { ...(body.name ? { name: String(body.name).trim().slice(0, 120) } : {}), ...(body.phone !== undefined ? { phone: String(body.phone).slice(0, 40) } : {}), ...(body.email !== undefined ? { email: String(body.email).slice(0, 160).toLowerCase() } : {}), ...(body.accountInformation !== undefined ? { accountInformation: String(body.accountInformation).slice(0, 1000) } : {}), ...(body.notes !== undefined ? { notes: String(body.notes).slice(0, 2000) } : {}), ...(typeof body.active === 'boolean' ? { active: body.active } : {}), ...(body.serviceChargePercent !== undefined ? { serviceChargePercent: Number(body.serviceChargePercent) } : {}), updatedBy: auth.userId }
    if (updates.serviceChargePercent !== undefined && (!Number.isFinite(updates.serviceChargePercent) || updates.serviceChargePercent < 0 || updates.serviceChargePercent > 100)) return NextResponse.json({ success: false, message: 'Courier service charge must be between 0 and 100 percent.' }, { status: 400 })
    const data = await CourierCompany.findByIdAndUpdate(body.id, { $set: updates }, { new: true, runValidators: true })
    if (!data) return NextResponse.json({ success: false, message: 'Courier company not found.' }, { status: 404 })
    return NextResponse.json({ success: true, message: 'Courier company updated.', data })
  } catch (error) { return catchError(error) }
}
