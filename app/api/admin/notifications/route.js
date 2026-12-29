import mongoose from 'mongoose'
import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import NotificationModel from '@/models/Notification.model'

export async function GET() {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return response(false, 403, 'Unauthorized.')

    await connectDB()
    const recipient = new mongoose.Types.ObjectId(auth.userId)
    const [notifications, unreadCount] = await Promise.all([
      NotificationModel.find({ recipient, recipientType: 'admin' })
        .select('type title message href readAt metadata createdAt')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      NotificationModel.countDocuments({ recipient, recipientType: 'admin', readAt: null }),
    ])
    return response(true, 200, 'Admin notifications loaded.', { notifications, unreadCount })
  } catch (error) {
    return catchError(error)
  }
}

export async function PATCH(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return response(false, 403, 'Unauthorized.')

    const payload = await request.json()
    await connectDB()
    const recipient = new mongoose.Types.ObjectId(auth.userId)
    if (payload?.all === true) {
      await NotificationModel.updateMany({ recipient, recipientType: 'admin', readAt: null }, { $set: { readAt: new Date() } })
    } else if (mongoose.isValidObjectId(payload?.id)) {
      await NotificationModel.updateOne({ _id: payload.id, recipient, recipientType: 'admin' }, { $set: { readAt: new Date() } })
    } else {
      return response(false, 400, 'A notification id is required.')
    }
    return response(true, 200, 'Notification updated.')
  } catch (error) {
    return catchError(error)
  }
}
