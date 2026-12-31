import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import CourierRider from '@/models/CourierRider.model'
import CourierCompany from '@/models/CourierCompany.model'

export async function GET() {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const [riders, companies] = await Promise.all([CourierRider.find().sort({ active: -1, name: 1 }).populate('courierCompany', 'name').lean(), CourierCompany.find({ active: true }).sort({ name: 1 }).lean()])
    return NextResponse.json({ success: true, data: { riders, companies } })
  } catch (error) { return catchError(error) }
}

export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const body = await request.json(); const name = String(body.name || '').trim(); const phone = String(body.phone || '').trim()
    if (name.length < 2 || name.length > 120 || phone.length < 7 || phone.length > 40) return NextResponse.json({ success: false, message: 'Enter a rider name and valid phone number.' }, { status: 400 })
    if (body.courierCompany && (!mongoose.isValidObjectId(body.courierCompany) || !await CourierCompany.exists({ _id: body.courierCompany, active: true }))) return NextResponse.json({ success: false, message: 'Select an active courier company.' }, { status: 400 })
    const data = await CourierRider.create({ name, phone, courierCompany: body.courierCompany || null, notes: String(body.notes || '').slice(0, 1000), createdBy: auth.userId })
    return NextResponse.json({ success: true, message: 'Rider added.', data }, { status: 201 })
  } catch (error) { return catchError(error) }
}

export async function PATCH(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const body = await request.json()
    if (!mongoose.isValidObjectId(body.id)) return NextResponse.json({ success: false, message: 'Select a valid rider.' }, { status: 400 })
    const data = await CourierRider.findByIdAndUpdate(body.id, { $set: { ...(typeof body.active === 'boolean' ? { active: body.active } : {}), ...(body.name ? { name: String(body.name).trim().slice(0, 120) } : {}), ...(body.phone ? { phone: String(body.phone).trim().slice(0, 40) } : {}), updatedBy: auth.userId } }, { new: true, runValidators: true })
    if (!data) return NextResponse.json({ success: false, message: 'Rider not found.' }, { status: 404 })
    return NextResponse.json({ success: true, message: 'Rider updated.', data })
  } catch (error) { return catchError(error) }
}
