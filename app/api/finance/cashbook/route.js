import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import CashbookTransaction from '@/models/CashbookTransaction.model'

const types = ['Supplier Payment', 'Refund Issued', 'Bank Transfer', 'Account Adjustment', 'Opening Balance']
const accounts = ['Cash', 'Bank Account', 'Digital Wallet', 'Other']
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB()
    const body = await request.json(); const amount = Math.round(Number(body.amount) * 100) / 100; const date = new Date(body.date)
    if (!types.includes(body.type) || !accounts.includes(body.account) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(date.valueOf())) return NextResponse.json({ success: false, message: 'Enter a valid cashbook type, account, positive amount, and date.' }, { status: 400 })
    if (body.type === 'Bank Transfer' && !['inflow', 'outflow'].includes(body.direction)) return NextResponse.json({ success: false, message: 'Choose the direction for this bank transfer.' }, { status: 400 })
    const direction = body.type === 'Opening Balance' ? 'inflow' : body.type === 'Account Adjustment' ? body.direction : body.type === 'Bank Transfer' ? body.direction : 'outflow'
    if (!['inflow', 'outflow'].includes(direction)) return NextResponse.json({ success: false, message: 'Choose an inflow or outflow direction.' }, { status: 400 })
    const data = await CashbookTransaction.create({ type: body.type, date, amount: Math.round(amount * 100) / 100, direction, account: body.account, source: String(body.source || '').slice(0, 160), reference: String(body.reference || '').slice(0, 160), notes: String(body.notes || '').slice(0, 1000), createdBy: auth.userId })
    return NextResponse.json({ success: true, message: 'Cashbook entry recorded.', data }, { status: 201 })
  } catch (error) { return catchError(error) }
}
