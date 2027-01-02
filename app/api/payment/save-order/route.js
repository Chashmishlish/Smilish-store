import { NextResponse } from "next/server";
import { orderNotification } from "@/email/orderNotification";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import sendMail from "@/lib/sendMail";
import { zSchema } from "@/lib/zodSchema";
import OrderModel from '@/models/Order.model'
import ProductVariantModel from '@/models/ProductVariant.model'
import CouponModel from '@/models/Coupon.model'
import { getEffectiveVariantPrice } from '@/lib/productPricing'
import { isVariantCombinationValid } from '@/lib/productSchemas'
import { getPublicCategories } from '@/lib/categoryVisibility'
import HomepageSettingsModel from '@/models/HomepageSettings.model'
import { calculateDeliveryCharges } from '@/lib/shipping'
import { notifyAdminsOfNewOrder, notifyCustomerOfNewOrder, notifyAdminsOfLowStock } from '@/lib/orderNotifications'
import { isAuthenticated } from '@/lib/authentication'
import { createPrivateOrderId } from '@/lib/orderTracking'
import z from "zod";
import mongoose from "mongoose";


export async function POST(request){
try {
    await connectDB()
    const payload = await request.json();

// Product data schema
const productSchema = z.object({
  productId: z.string().length(24, 'Invalid product id format'),
  variantId: z.string().length(24, 'Invalid variant id format'),
  qty: z.number().int().min(1),
});

// Form data schema
const orderSchema = zSchema
  .pick({
    firstName: true,
    lastName: true,
    email: true,
    phone: true,
    altPhone: true,
    address: true,
    apartment: true,
    street: true,
    country: true,
    state: true,
    city: true,
    pincode: true,
    landmark: true,
    ordernote: true,
    paymentMethod: true,
  })
  .extend({
    altPhone: z.string().regex(/^(?:\+92|0)?[0-9]{10}$/, 'Invalid alternate phone number format').optional().or(z.literal('')),
    pincode: z.string().regex(/^[0-9]{5}$/, 'Postal code must be 5 digits').optional().or(z.literal('')),
    landmark: z.string().min(2).max(100).optional().or(z.literal('')),
    street: z.string().optional(),
    apartment: z.string().optional(),
    subTotal: z.number().nonnegative().optional(),
    discount: z.number().nonnegative().optional(),
    couponDiscountAmount: z.number().nonnegative().optional(),
    couponCode: z.string().optional(),
    code: z.string().optional(),
    totalAmount: z.number().nonnegative().optional(),
    products: z.array(productSchema).min(1).max(100),
  });

// Validate payload
const validate = orderSchema.safeParse(payload);
if (!validate.success) {
  return response(false, 400, 'Invalid or missing fields.', { error: validate.error });
}

const validatedData = validate.data;
const auth = await isAuthenticated('user')
const publicCategories = await getPublicCategories()
const publicCategoryIds = publicCategories.map((category) => category._id)
const productIds = [...new Set(validatedData.products.map((product) => product.productId.toLowerCase()))]
const variantIds = [...new Set(validatedData.products.map((product) => product.variantId.toLowerCase()))]

if (
  !productIds.every((id) => mongoose.isValidObjectId(id)) ||
  !variantIds.every((id) => mongoose.isValidObjectId(id))
) {
  return response(false, 400, 'Invalid product or variant ID.')
}

const availableVariants = await ProductVariantModel.find({
  _id: { $in: variantIds },
  deletedAt: null,
  $or: [{ status: 'published' }, { status: { $exists: false } }],
}).populate({
  path: 'product',
  match: {
    deletedAt: null,
    category: { $in: publicCategoryIds },
    $or: [{ status: 'published' }, { status: { $exists: false } }],
  },
}).lean()
const variantProductById = new Map(
  availableVariants.filter((variant) => variant.product)
    .map((variant) => [String(variant._id), String(variant.product._id)])
)
if (
  variantProductById.size !== variantIds.length ||
  validatedData.products.some((product) =>
    variantProductById.get(product.variantId.toLowerCase()) !== product.productId.toLowerCase()
  )
) {
  return response(false, 409, 'One or more product options are no longer available.')
}

const variantsById = new Map(availableVariants
  .filter((variant) => variant.product)
  .map((variant) => [String(variant._id), variant]))
if (validatedData.products.some((item) => {
  const variant = variantsById.get(item.variantId.toLowerCase())
  return !isVariantCombinationValid(variant.product, variant)
})) {
  return response(false, 409, 'One or more product options are no longer available.')
}
const orderProducts = validatedData.products.map((item) => {
  const variant = variantsById.get(item.variantId.toLowerCase())
  const price = getEffectiveVariantPrice(variant.product, variant)
  const unitCost = variant.purchaseCost ?? variant.product.purchaseCost
  return {
    productId: variant.product._id,
    variantId: variant._id,
    name: variant.product.name,
    qty: item.qty,
    mrp: price.mrp,
    sellingPrice: price.sellingPrice,
    unitCostSnapshot: unitCost !== null && unitCost !== undefined && Number.isFinite(Number(unitCost)) ? Number(unitCost) : null,
  }
})
const requestedByVariant = new Map()
for (const item of validatedData.products) {
  const key = item.variantId.toLowerCase()
  requestedByVariant.set(key, (requestedByVariant.get(key) || 0) + item.qty)
}
for (const [variantId, quantity] of requestedByVariant) {
  const variant = variantsById.get(variantId)
  if (variant.stock !== null && variant.stock !== undefined && variant.stock < quantity) {
    return response(false, 409, `${variant.product.name} has only ${variant.stock} left in stock.`)
  }
}
const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100
const subTotal = roundMoney(orderProducts.reduce((total, item) => total + item.sellingPrice * item.qty, 0))
const couponCode = validatedData.couponCode || validatedData.code || null
let couponDiscountAmount = 0
if (couponCode) {
  const coupon = await CouponModel.findOne({
    code: couponCode,
    deletedAt: null,
    validity: { $gte: new Date() },
  }).lean()
  if (!coupon) return response(false, 409, 'Coupon is invalid or expired.')
  if (subTotal < Number(coupon.minimumShoppingAmount || 0)) {
    return response(false, 409, `You need to shop at least Rs ${coupon.minimumShoppingAmount} to use this coupon.`)
  }
  const discountPercent = Number(coupon.discountPercent)
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    return response(false, 409, 'Coupon discount is invalid.')
  }
  couponDiscountAmount = roundMoney(subTotal * discountPercent / 100)
}
const homepageSettings = await HomepageSettingsModel.findOne({ key: 'home' })
  .select('freeDeliveryEnabled freeDeliveryThreshold')
  .lean()
const deliveryCharges = calculateDeliveryCharges(
  subTotal,
  Boolean(homepageSettings?.freeDeliveryEnabled),
  homepageSettings?.freeDeliveryThreshold
)
const discount = 0
const totalAmount = roundMoney(Math.max(0, subTotal - couponDiscountAmount + deliveryCharges))
const orderId = createPrivateOrderId()

// Reserve tracked stock atomically so simultaneous checkouts cannot oversell.
const reservedStock = []
for (const [variantId, quantity] of requestedByVariant) {
  const variant = variantsById.get(variantId)
  if (variant.stock === null || variant.stock === undefined) continue
  const reserved = await ProductVariantModel.findOneAndUpdate(
    { _id: variant._id, deletedAt: null, $or: [{ status: 'published' }, { status: { $exists: false } }], stock: { $gte: quantity } },
    { $inc: { stock: -quantity } },
    { new: false }
  ).select('_id stock product sku color size optionValues').lean()
  if (!reserved) {
    await Promise.all(reservedStock.map((item) => ProductVariantModel.updateOne(
      { _id: item.variantId }, { $inc: { stock: item.quantity } }
    )))
    return response(false, 409, 'Stock changed while placing your order. Please review your cart and try again.')
  }
  reservedStock.push({ variantId: reserved._id, quantity, previousStock: reserved.stock })
}

// Create new order
let newOrder
try {
newOrder = await OrderModel.create({
    user: auth.isAuth ? new mongoose.Types.ObjectId(auth.userId) : undefined,
  firstName: validatedData.firstName,
  lastName: validatedData.lastName,
  email: validatedData.email,
  phone: validatedData.phone,
  altPhone: validatedData.altPhone,
  address: validatedData.address,
  apartment: validatedData.apartment,
  street: validatedData.street,
  country: validatedData.country,
  state: validatedData.state,
  city: validatedData.city,
  pincode: validatedData.pincode,
  landmark: validatedData.landmark,
 ordernote: validatedData.ordernote || '',
   products: orderProducts,
  subTotal,
   deliveryCharges,
  discount,
  couponDiscountAmount,
  couponCode,
  totalAmount,
  order_id: orderId,
  paymentMethod: validatedData.paymentMethod,
  status: 'pending',
});
} catch (orderError) {
  await Promise.all(reservedStock.map((item) => ProductVariantModel.updateOne(
    { _id: item.variantId }, { $inc: { stock: item.quantity } }
  )))
  throw orderError
}

    try {
      await Promise.all([notifyAdminsOfNewOrder(newOrder), notifyCustomerOfNewOrder(newOrder)])
    } catch (notificationError) {
      console.error('Admin order notification failed:', notificationError?.message)
    }

    try {
      await Promise.all(reservedStock
        .filter((item) => item.previousStock - item.quantity < 4)
        .map((item) => {
          const variant = variantsById.get(String(item.variantId))
          return notifyAdminsOfLowStock({
            variant,
            productName: variant.product.name,
            remainingStock: item.previousStock - item.quantity,
            orderId: newOrder.order_id,
          })
        }))
    } catch (notificationError) {
      console.error('Low stock notification failed:', notificationError?.message)
    }

 // Send order confirmation email
    try {
      const mailData = {
        order_id: orderId,
        orderDetailsUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/order-details/${orderId}`,
      };

      const emailResult = await sendMail(
        "Order placed successfully.",
        validatedData.email,
        orderNotification(mailData)
      );
      if (!emailResult?.success) {
        console.error('Order confirmation email was not sent.')
      }
      return NextResponse.json(
        {
          success: true,
          message: emailResult?.success
            ? 'Order saved successfully.'
            : 'Order saved, but the confirmation email could not be sent.',
          emailSent: emailResult?.success === true,
          data: newOrder,
        },
        { status: 200 }
      )
    } catch (emailError) {
      console.error('Order confirmation email failed:', emailError?.name || 'UnknownError')
      return NextResponse.json(
        {
          success: true,
          message: 'Order saved, but the confirmation email could not be sent.',
          emailSent: false,
          data: newOrder,
        },
        { status: 200 }
      )
    }
  } catch (error) {
    return catchError(error);
  }
}
