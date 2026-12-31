import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import OrderModel from '@/models/Order.model'

export async function GET(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const params = request.nextUrl.searchParams; const start = params.get('from') ? new Date(params.get('from')) : null; const end = params.get('until') ? new Date(params.get('until')) : null
    if ((start && !Number.isFinite(start.valueOf())) || (end && !Number.isFinite(end.valueOf()))) return NextResponse.json({ success: false, message: 'Invalid date range.' }, { status: 400 })
    const date = {}; if (start) date.$gte = start; if (end) date.$lt = end
    const query = { deletedAt: null, ...(Object.keys(date).length ? { createdAt: date } : {}) }
    const [monthly, products] = await Promise.all([
      OrderModel.aggregate([{ $match: query }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, totalOrders: { $sum: 1 }, totalProductsSold: { $sum: { $size: { $ifNull: ['$products', []] } } }, totalQuantitySold: { $sum: { $reduce: { input: { $ifNull: ['$products', []] }, initialValue: 0, in: { $add: ['$$value', { $ifNull: ['$$this.qty', 0] }] } } } }, grossProductRevenue: { $sum: '$subTotal' }, discounts: { $sum: '$discount' }, couponDiscounts: { $sum: '$couponDiscountAmount' }, deliveryCharges: { $sum: '$deliveryCharges' }, finalOrderAmount: { $sum: '$totalAmount' }, cancelledOrders: { $sum: { $cond: [{ $in: ['$status', ['cancelled', 'canceled']] }, 1, 0] } }, returnedOrders: { $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] } }, netSales: { $sum: { $cond: [{ $in: ['$status', ['cancelled', 'canceled', 'returned', 'refunded']] }, 0, { $max: [0, { $subtract: ['$totalAmount', { $ifNull: ['$refundedAmount', 0] }] }] }] } } } }, { $sort: { '_id.year': -1, '_id.month': -1 } }, { $limit: 36 }]),
      OrderModel.aggregate([{ $match: query }, { $match: { status: { $nin: ['cancelled', 'canceled', 'returned', 'refunded'] } } }, { $unwind: '$products' }, { $group: { _id: { productId: '$products.productId', name: '$products.name', variantId: '$products.variantId' }, quantitySold: { $sum: '$products.qty' }, revenue: { $sum: { $multiply: ['$products.sellingPrice', '$products.qty'] } }, productCost: { $sum: { $multiply: [{ $ifNull: ['$products.unitCostSnapshot', 0] }, '$products.qty'] } }, unknownCostLines: { $sum: { $cond: [{ $or: [{ $eq: [{ $ifNull: ['$products.unitCostSnapshot', null] }, null] }, { $gt: [{ $ifNull: ['$refundedAmount', 0] }, 0] }] }, 1, 0] } } } }, { $sort: { quantitySold: -1, revenue: -1 } }, { $limit: 100 }]),
    ])
    const productData = products.map((row) => ({ productId: row._id.productId, name: row._id.name, variantId: row._id.variantId, quantitySold: row.quantitySold, revenue: row.revenue, productCost: row.unknownCostLines ? null : row.productCost, grossProfit: row.unknownCostLines ? null : row.revenue - row.productCost, profitMargin: row.unknownCostLines || row.revenue <= 0 ? null : ((row.revenue - row.productCost) / row.revenue) * 100 }))
    return NextResponse.json({ success: true, data: { monthly, products: productData } })
  } catch (error) { return catchError(error) }
}
