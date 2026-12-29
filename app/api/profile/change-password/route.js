import { z } from 'zod'
import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import UserModel from '@/models/user.model'

const passwordSchema = z.object({
  newPassword: z.string().min(8, 'Use at least 8 characters.').max(64, 'Password must be 64 characters or fewer.'),
  confirmPassword: z.string().min(1, 'Confirm your new password.'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'The passwords do not match.',
})

export async function POST(request) {
  try {
    const auth = await isAuthenticated('user')
    if (!auth.isAuth) return response(false, 401, 'Please sign in to change your password.')

    const parsed = passwordSchema.safeParse(await request.json())
    if (!parsed.success) {
      return response(false, 400, parsed.error.issues[0]?.message || 'Enter a valid new password.')
    }

    await connectDB()
    const user = await UserModel.findOne({ _id: auth.userId, deletedAt: null }).select('+password')
    if (!user) return response(false, 404, 'Account not found.')

    user.password = parsed.data.newPassword
    await user.save()
    return response(true, 200, 'Your password has been changed.')
  } catch (error) {
    return catchError(error)
  }
}
