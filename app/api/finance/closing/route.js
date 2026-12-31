import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import OrderModel from '@/models/Order.model'
import PaymentTransaction from '@/models/PaymentTransaction.model'
import Expense from '@/models/Expense.model'
import CashbookTransaction from '@/models/CashbookTransaction.model'
import CourierRemittance from '@/models/CourierRemittance.model'
import MonthlyClosing from '@/models/MonthlyClosing.model'

export async function GET() {
  try { const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB(); const data = await MonthlyClosing.find().sort({ year: -1, month: -1 }).lean(); return NextResponse.json({ success: true, data }) } catch (error) { return catchError(error) }
}
export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin'); if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 }); await connectDB()
    const body = await request.json(); const month = Number(body.month); const year = Number(body.year)
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 9999) return NextResponse.json({ success: false, message: 'Select a valid month and year.' }, { status: 400 })
    const periodStart = new Date(Date.UTC(year, month - 1, 1)); const periodEnd = new Date(Date.UTC(year, month, 1)); const date = { $gte: periodStart, $lt: periodEnd }
    const existing = await MonthlyClosing.findOne({ month, year }).lean()
    if (existing) return NextResponse.json({ success: false, message: 'This month is already closed. Record an auditable adjustment for corrections.' }, { status: 409 })
    const orderQuery = { createdAt: date, deletedAt: null, status: { $nin: ['cancelled', 'canceled', 'refunded', 'returned'] } }
    const [orders, payments, expenses, cashbook, remittances, previous, productCosts] = await Promise.all([
      OrderModel.aggregate([{ $match: orderQuery }, { $group: { _id: null, sales: { $sum: { $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$refundedAmount', 0] }] }] } }, count: { $sum: 1 }, lines: { $sum: { $size: { $ifNull: ['$products', []] } } }, quantity: { $sum: { $reduce: { input: { $ifNull: ['$products', []] }, initialValue: 0, in: { $add: ['$$value', { $ifNull: ['$$this.qty', 0] }] } } } }, pending: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Refunded'] }, 0, { $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$amountPaid', 0] }] }] }] } }, delivery: { $sum: '$deliveryCharges' } } }]),
      PaymentTransaction.aggregate([{ $match: { date, kind: 'payment', status: 'Paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { date, category: { $ne: 'Product Purchasing' } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      CashbookTransaction.aggregate([{ $match: { date } }, { $group: { _id: null, movement: { $sum: { $cond: [{ $eq: ['$direction', 'inflow'] }, '$amount', { $multiply: ['$amount', -1] }] } } } }]),
      CourierRemittance.aggregate([{ $match: { date } }, { $group: { _id: null, total: { $sum: '$amountReceived' } } }]),
      MonthlyClosing.findOne({ periodEnd: { $lte: periodStart } }).sort({ periodEnd: -1 }).select('closingCashBalance periodEnd').lean(),
      OrderModel.aggregate([{ $match: orderQuery }, { $unwind: '$products' }, { $group: { _id: null, revenue: { $sum: { $multiply: ['$products.sellingPrice', '$products.qty'] } }, cost: { $sum: { $multiply: [{ $ifNull: ['$products.unitCostSnapshot', 0] }, '$products.qty'] } }, unknownLines: { $sum: { $cond: [{ $or: [{ $eq: [{ $ifNull: ['$products.unitCostSnapshot', null] }, null] }, { $gt: [{ $ifNull: ['$refundedAmount', 0] }, 0] }] }, 1, 0] } } } }]),
    ])
    const openingDate = previous?.periodEnd || new Date(0)
    const openingMovement = await CashbookTransaction.aggregate([{ $match: { date: { $gte: openingDate, $lt: periodStart } } }, { $group: { _id: null, movement: { $sum: { $cond: [{ $eq: ['$direction', 'inflow'] }, '$amount', { $multiply: ['$amount', -1] }] } } } }])
    const balanceMovement = Number(cashbook[0]?.movement || 0); const openingBalance = Number(previous?.closingCashBalance || 0) + Number(openingMovement[0]?.movement || 0)
    const summary = orders[0] || {}; const expenseTotal = Number(expenses[0]?.total || 0); const costSummary = productCosts[0]; const totalProductCosts = costSummary && costSummary.unknownLines === 0 ? Number(costSummary.cost || 0) : null; const grossProfit = Number(summary.count || 0) === 0 ? 0 : totalProductCosts == null ? null : Number(costSummary.revenue || 0) - totalProductCosts
    const data = await MonthlyClosing.create({ month, year, periodStart, periodEnd, openingBalance, totalSales: Number(summary.sales || 0), totalOrders: Number(summary.count || 0), totalItemsSold: Number(summary.quantity || 0), totalProductCosts, totalPaymentsReceived: Number(payments[0]?.total || 0), pendingCollections: Number(summary.pending || 0), courierRemittances: Number(remittances[0]?.total || 0), deliveryCharges: Number(summary.delivery || 0), totalExpenses: expenseTotal, grossProfit, netProfit: grossProfit == null ? null : grossProfit - expenseTotal, closingCashBalance: openingBalance + balanceMovement, closedBy: auth.userId })
    return NextResponse.json({ success: true, message: 'Monthly closing saved and locked.', data }, { status: 201 })
  } catch (error) { if (error?.code === 11000) return NextResponse.json({ success: false, message: 'This month is already closed. Record an auditable adjustment for corrections.' }, { status: 409 }); return catchError(error) }
}
