import OrderModel from '@/models/Order.model'
import UserModel from '@/models/user.model'

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function claimGuestOrders(userId) {
  const user = await UserModel.findOne({ _id: userId, deletedAt: null }).select('email').lean()
  if (!user?.email) return 0

  const result = await OrderModel.updateMany(
    {
      user: null,
      deletedAt: null,
      email: { $regex: `^${escapeRegex(user.email.trim())}$`, $options: 'i' },
    },
    { $set: { user: user._id } }
  )
  return result.modifiedCount || 0
}
