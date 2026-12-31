import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import OrderModel from '@/models/Order.model'
import PaymentTransaction from '@/models/PaymentTransaction.model'
import Expense from '@/models/Expense.model'
import CashbookTransaction from '@/models/CashbookTransaction.model'

const round = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100
const validDate = (value) => { const d = new Date(value); return Number.isNaN(d.valueOf()) ? null : d }

export async function GET(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const params = request.nextUrl.searchParams
    const from = validDate(params.get('from'))
    const until = validDate(params.get('until'))
    if ((params.has('from') && !from) || (params.has('until') && !until) || (from && until && from >= until)) return NextResponse.json({ success: false, message: 'Enter a valid date range.' }, { status: 400 })
    const range = {}
    if (from) range.$gte = from
    if (until) range.$lt = until
    const orderQuery = { deletedAt: null, ...(Object.keys(range).length ? { createdAt: range } : {}) }
    const [orders, payments, expenses, cashbook, orderSummaryRows, paymentSummaryRows, expenseSummaryRows, cashSummaryRows, paymentMethodRows, productProfitRows] = await Promise.all([
      OrderModel.find(orderQuery).select('order_id firstName lastName phone address city state country products subTotal deliveryCharges discount couponDiscountAmount totalAmount amountPaid refundedAmount paymentStatus paymentMethod status createdAt').sort({ createdAt: -1 }).limit(100).lean(),
      PaymentTransaction.find(Object.keys(range).length ? { date: range } : {}).sort({ date: -1 }).limit(200).lean(),
      Expense.find(Object.keys(range).length ? { date: range } : {}).sort({ date: -1 }).limit(100).lean(),
      CashbookTransaction.find(Object.keys(range).length ? { date: range } : {}).sort({ date: -1 }).limit(500).lean(),
      OrderModel.aggregate([{ $match: orderQuery }, { $match: { status: { $nin: ['cancelled', 'canceled', 'refunded', 'returned'] } } }, { $group: { _id: null, totalSales: { $sum: { $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$refundedAmount', 0] }] }] } }, totalOrders: { $sum: 1 }, totalItemsSold: { $sum: { $size: { $ifNull: ['$products', []] } } }, quantitySold: { $sum: { $reduce: { input: { $ifNull: ['$products', []] }, initialValue: 0, in: { $add: ['$$value', { $ifNull: ['$$this.qty', 0] }] } } } }, pendingCollections: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Refunded'] }, 0, { $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$amountPaid', 0] }] }] }] } } } }]),
      PaymentTransaction.aggregate([{ $match: { ...(Object.keys(range).length ? { date: range } : {}), kind: 'payment', status: 'Paid' } }, { $group: { _id: null, amountReceived: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { ...(Object.keys(range).length ? { date: range } : {}), category: { $ne: 'Product Purchasing' } } }, { $group: { _id: null, totalExpenses: { $sum: '$amount' } } }]),
      CashbookTransaction.aggregate([{ $match: Object.keys(range).length ? { date: range } : {} }, { $group: { _id: null, inflows: { $sum: { $cond: [{ $eq: ['$direction', 'inflow'] }, '$amount', 0] } }, outflows: { $sum: { $cond: [{ $eq: ['$direction', 'outflow'] }, '$amount', 0] } } } }]),
      PaymentTransaction.aggregate([{ $match: { ...(Object.keys(range).length ? { date: range } : {}), kind: 'payment', status: 'Paid' } }, { $group: { _id: '$method', value: { $sum: '$amount' } } }]),
      OrderModel.aggregate([{ $match: { ...orderQuery, status: { $nin: ['cancelled', 'canceled', 'refunded', 'returned'] } } }, { $unwind: '$products' }, { $group: { _id: null, revenue: { $sum: { $multiply: ['$products.sellingPrice', '$products.qty'] } }, cost: { $sum: { $multiply: [{ $ifNull: ['$products.unitCostSnapshot', 0] }, '$products.qty'] } }, unknownLines: { $sum: { $cond: [{ $or: [{ $eq: [{ $ifNull: ['$products.unitCostSnapshot', null] }, null] }, { $gt: [{ $ifNull: ['$refundedAmount', 0] }, 0] }] }, 1, 0] } } } }]),
    ])
    const paidByOrder = new Map()
    payments.filter((p) => p.kind !== 'refund' && p.status === 'Paid').forEach((p) => paidByOrder.set(String(p.order), round((paidByOrder.get(String(p.order)) || 0) + p.amount)))
    const summary = orderSummaryRows[0] || {}
    const totalSales = round(summary.totalSales || 0)
    const pendingCollections = round(summary.pendingCollections || 0)
    const amountReceived = round(paymentSummaryRows[0]?.amountReceived || 0)
    const refundSummary = await PaymentTransaction.aggregate([{ $match: { ...(Object.keys(range).length ? { date: range } : {}), kind: 'refund' } }, { $group: { _id: null, total: { $sum: '$amount' } } }])
    const refundsIssued = round(refundSummary[0]?.total || 0)
    const expenseTotal = round(expenseSummaryRows[0]?.totalExpenses || 0)
    const productProfit = productProfitRows[0]
    const grossProfit = !summary.totalOrders ? 0 : productProfit && productProfit.unknownLines === 0 ? round(Number(productProfit.revenue || 0) - Number(productProfit.cost || 0)) : null
    const cashBalance = round(Number(cashSummaryRows[0]?.inflows || 0) - Number(cashSummaryRows[0]?.outflows || 0))
    const paymentMethods = paymentMethodRows.map((row) => ({ name: row._id, value: round(row.value) }))
    return NextResponse.json({ success: true, data: { totalSales, totalOrders: summary.totalOrders || 0, totalItemsSold: summary.totalItemsSold || 0, quantitySold: summary.quantitySold || 0, amountReceived, refundsIssued, pendingCollections, totalExpenses: expenseTotal, grossProfit, netProfit: grossProfit == null ? null : round(grossProfit - expenseTotal), cashBalance, paymentMethods, orders: orders.slice(0, 12).map((o) => ({ ...o, amountReceived: Number(o.amountPaid || paidByOrder.get(String(o._id)) || 0), paymentStatus: o.paymentStatus || ((paidByOrder.get(String(o._id)) || 0) >= Number(o.totalAmount || 0) && Number(o.totalAmount || 0) > 0 ? 'Paid' : (paidByOrder.get(String(o._id)) || 0) > 0 ? 'Partially Paid' : 'Unpaid') })), paymentOrders: orders.map((o) => ({ _id: o._id, order_id: o.order_id, firstName: o.firstName, lastName: o.lastName, totalAmount: o.totalAmount, amountReceived: Number(o.amountPaid || 0), refundedAmount: Number(o.refundedAmount || 0) })), payments: payments.slice(0, 10), expenses: expenses.slice(0, 8), cashbook: cashbook.slice(0, 20) } })
  } catch (error) { return catchError(error) }
}
