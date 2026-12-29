import { emailVerificationLink } from '@/email/emailVerificationLink'
import { otpEmail } from '@/email/otpVerificationLink'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, generateOTP } from '@/lib/helperFunction'
import { sendMail } from '@/lib/sendMail'
import { zSchema } from '@/lib/zodSchema'
import OTPModel from '@/models/Otp.model'
import UserModel from '@/models/user.model'
import { SignJWT } from 'jose'
import { z } from 'zod'

function loginResponse(success, status, message, data = null) {
  const safeData = data?.issues
    ? data.issues.map((error) => ({ path: error.path.join('.'), message: error.message }))
    : data
  return Response.json({ success, status, message, data: safeData }, { status })
}

export async function POST(request) {
  try {
    await connectDB()
    const payload = await request.json()
    const validationSchema = zSchema.pick({ email: true }).extend({
      password: z.string().min(1, 'Password is required.'),
    })
    const validated = validationSchema.safeParse(payload)
    if (!validated.success) {
      return loginResponse(false, 400, 'Invalid or missing input field.', validated.error)
    }

    const email = validated.data.email.trim().toLowerCase()
    const { password } = validated.data
    const user = await UserModel.findOne({ email, deletedAt: null }).select('+password')
    if (!user || !await user.comparePassword(password)) {
      return loginResponse(false, 400, 'Invalid login credentials.')
    }

    if (!user.isEmailVerified) {
      if (!process.env.SECRET_KEY || !process.env.NEXT_PUBLIC_BASE_URL) {
        console.error('Email verification is missing required server configuration.')
        return loginResponse(false, 503, 'Email verification is temporarily unavailable. Please try again shortly.')
      }
      const token = await new SignJWT({ userID: user._id.toString() })
        .setIssuedAt()
        .setExpirationTime('1h')
        .setProtectedHeader({ alg: 'HS256' })
        .sign(new TextEncoder().encode(process.env.SECRET_KEY))
      const emailResult = await sendMail(
        'Email Verification request from Smilish Store',
        email,
        emailVerificationLink(`${process.env.NEXT_PUBLIC_BASE_URL}/auth/verify-email/${token}`)
      )
      if (!emailResult.success) {
        return loginResponse(false, 503, "We couldn't send the verification email right now. Please try again shortly.")
      }
      return loginResponse(false, 401, 'Your email is not verified. We have sent a verification link to your registered email address.')
    }

    await OTPModel.deleteMany({ email })
    const otp = generateOTP()
    await new OTPModel({ email, otp }).save()
    const emailResult = await sendMail('Your login verification code', email, otpEmail(otp))
    if (!emailResult.success) {
      await OTPModel.deleteOne({ email, otp })
      return loginResponse(false, 503, "We couldn't send your login code right now. Please try again shortly.")
    }

    return loginResponse(true, 200, 'Please verify your device with the OTP sent to your email.', { email })
  } catch (error) {
    console.error('Login request failed:', error?.name || 'UnknownError', error?.message || '')
    return catchError(error)
  }
}
