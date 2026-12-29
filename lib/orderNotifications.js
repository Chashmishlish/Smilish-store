import NotificationModel from '@/models/Notification.model'
import UserModel from '@/models/user.model'

async function upsertNotification(notification) {
  await NotificationModel.updateOne(
    { recipient: notification.recipient, eventKey: notification.eventKey },
    { $setOnInsert: notification },
    { upsert: true }
  )
}

export async function notifyAdminsOfNewOrder(order) {
  const admins = await UserModel.find({ role: 'admin', deletedAt: null }).select('_id').lean()
  await Promise.all(admins.map((admin) => upsertNotification({
    recipient: admin._id,
    recipientType: 'admin',
    type: 'order_placed',
    title: 'New order received',
    message: `Order ${order.order_id} was placed for Rs ${Number(order.totalAmount || 0).toLocaleString('en-PK')}.`,
    href: `/admin/orders/details/${encodeURIComponent(order.order_id)}`,
    eventKey: `order:${order._id}:placed`,
    metadata: { orderId: order.order_id, status: order.status },
  })))
}

export async function notifyCustomerOfNewOrder(order) {
  if (!order.user) return
  await upsertNotification({
    recipient: order.user,
    recipientType: 'user',
    type: 'order_placed',
    title: 'Order placed successfully',
    message: `We received order ${order.order_id}. You can follow its progress here.`,
    href: `/order-details/${encodeURIComponent(order.order_id)}`,
    eventKey: `order:${order._id}:placed`,
    metadata: { orderId: order.order_id, status: order.status },
  })
}

export async function notifyCustomerOfOrderStatus(order, status) {
  if (!order.user) return
  const statusLabel = String(status || '').replaceAll('_', ' ')
  await upsertNotification({
    recipient: order.user,
    recipientType: 'user',
    type: 'order_status',
    title: 'Order status updated',
    message: `Order ${order.order_id} is now ${statusLabel}.`,
    href: `/order-details/${encodeURIComponent(order.order_id)}`,
    eventKey: `order:${order._id}:status:${status}`,
    metadata: { orderId: order.order_id, status },
  })
}

export async function notifyAdminsOfReview(review) {
  const admins = await UserModel.find({ role: 'admin', deletedAt: null }).select('_id').lean()
  await Promise.all(admins.map((admin) => upsertNotification({
    recipient: admin._id,
    recipientType: 'admin',
    type: 'review_received',
    title: review.verifiedPurchase ? 'Verified product review received' : 'New product review received',
    message: `${Number(review.rating || 0)} star review submitted${review.productName ? ` for ${review.productName}` : ''}.`,
    href: '/admin/review',
    eventKey: `review:${review._id}:created`,
    metadata: { productId: String(review.product) },
  })))
}

export async function notifyAdminsOfLowStock({ variant, productName, remainingStock, orderId }) {
  const admins = await UserModel.find({ role: 'admin', deletedAt: null }).select('_id').lean()
  const options = (variant.optionValues || [])
    .map((option) => `${option.label}: ${option.value}`).join(', ')
  const detail = options || [variant.color, variant.size].filter(Boolean).join(' / ') || variant.sku
  await Promise.all(admins.map((admin) => upsertNotification({
    recipient: admin._id,
    recipientType: 'admin',
    type: 'low_stock',
    title: 'Low stock alert',
    message: `${productName} (${detail}) has ${remainingStock} left. Please restock it.`,
    href: `/admin/product-variant/edit/${encodeURIComponent(variant._id)}`,
    eventKey: `stock:${variant._id}:order:${orderId}`,
    metadata: {
      orderId: String(orderId || ''),
      productId: String(variant.product?._id || variant.product || ''),
      variantId: String(variant._id),
      stockRemaining: remainingStock,
    },
  })))
}
