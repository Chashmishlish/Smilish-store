import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/databaseConnection'
import { isAuthenticated } from '@/lib/authentication'
import { catchError } from '@/lib/helperFunction'
import ProductModel from '@/models/Product.model'
import ProductVariantModel from '@/models/ProductVariant.model'
import ProductCostHistory from '@/models/ProductCostHistory.model'

export async function GET() {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const [products, variants, history] = await Promise.all([
      ProductModel.find({ deletedAt: null }).select('name purchaseCost purchaseSupplier').sort({ name: 1 }).limit(500).lean(),
      ProductVariantModel.find({ deletedAt: null }).populate('product', 'name').select('product sku color size purchaseCost purchaseSupplier').sort({ sku: 1 }).limit(1000).lean(),
      ProductCostHistory.find().sort({ effectiveAt: -1 }).limit(100).populate('product', 'name').lean(),
    ])
    return NextResponse.json({ success: true, data: { products, variants, history } })
  } catch (error) { return catchError(error) }
}

export async function POST(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 403 })
    await connectDB()
    const body = await request.json(); const cost = Number(body.unitCost); const effectiveAt = new Date(body.effectiveAt)
    if (!mongoose.isValidObjectId(body.product) || (body.variant && !mongoose.isValidObjectId(body.variant)) || !Number.isFinite(cost) || cost < 0 || !Number.isFinite(effectiveAt.valueOf())) return NextResponse.json({ success: false, message: 'Enter a valid product, cost, and effective date.' }, { status: 400 })
    const product = await ProductModel.findOne({ _id: body.product, deletedAt: null })
    if (!product) return NextResponse.json({ success: false, message: 'Product not found.' }, { status: 404 })
    let target = product
    if (body.variant) {
      target = await ProductVariantModel.findOne({ _id: body.variant, product: product._id, deletedAt: null })
      if (!target) return NextResponse.json({ success: false, message: 'Variant does not belong to this product.' }, { status: 400 })
    }
    target.purchaseCost = Math.round(cost * 100) / 100; target.purchaseSupplier = String(body.supplier || '').slice(0, 160); await target.save()
    const history = await ProductCostHistory.create({ product: product._id, variant: body.variant || null, unitCost: target.purchaseCost, supplier: target.purchaseSupplier, effectiveAt, notes: String(body.notes || '').slice(0, 1000), createdBy: auth.userId })
    return NextResponse.json({ success: true, message: 'Purchase cost updated. Existing order cost snapshots are unchanged.', data: history }, { status: 201 })
  } catch (error) { return catchError(error) }
}
