import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import Expense from '@/models/Expense.model'
import CashbookTransaction from '@/models/CashbookTransaction.model'

const categories = ['Product Purchasing', 'Packaging', 'Courier / Delivery', 'Marketing', 'Advertising', 'Website Maintenance', 'Salaries', 'Operational Expenses', 'Miscellaneous']
export async function GET() {
  try { const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB(); const data = await Expense.find().sort({ date: -1 }).limit(500).lean(); return NextResponse.json({ success: true, data }) } catch (error) { return catchError(error) }
}
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const body = await request.json(); const amount = Math.round(Number(body.amount) * 100) / 100; const date = new Date(body.date)
    if (!categories.includes(body.category) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(date.valueOf())) return NextResponse.json({ success: false, message: 'Enter a valid category, positive amount, and date.' }, { status: 400 })
    const data = await Expense.create({ category: body.category, amount: Math.round(amount * 100) / 100, date, account: ['Cash', 'Bank Account', 'Digital Wallet', 'Other'].includes(body.account) ? body.account : 'Cash', notes: String(body.notes || '').slice(0, 1000), receiptUrl: String(body.receiptUrl || '').slice(0, 500), createdBy: auth.userId })
    try { if (data.category !== 'Product Purchasing') await CashbookTransaction.create({ type: 'Expense Paid', date, amount: data.amount, direction: 'outflow', account: data.account, source: data.category, relatedExpense: data._id, notes: data.notes, createdBy: auth.userId }) }
    catch (error) { await Expense.deleteOne({ _id: data._id }); throw error }
    return NextResponse.json({ success: true, message: 'Expense recorded.', data }, { status: 201 })
  } catch (error) { return catchError(error) }
}
