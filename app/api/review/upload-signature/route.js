import cloudinary from '@/lib/cloudinary'
import { catchError, response } from '@/lib/helperFunction'
import { isAuthenticated } from '@/lib/authentication'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const auth = await isAuthenticated('user')
    if (!auth.isAuth) return response(false, 403, 'Sign in to upload review photos.')

    const { paramsToSign } = await request.json()
    if (!paramsToSign || typeof paramsToSign !== 'object' || Array.isArray(paramsToSign)) {
      return response(false, 400, 'Invalid upload-signature parameters.')
    }
    if (
      paramsToSign.folder !== 'reviews' ||
      paramsToSign.upload_preset !== process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
      (paramsToSign.public_id && !String(paramsToSign.public_id).startsWith('reviews/')) ||
      paramsToSign.overwrite === true ||
      !process.env.CLOUDINARY_SECRET_KEY
    ) {
      return response(false, 400, 'Review photo upload is not configured.')
    }

    const signature = cloudinary.utils.api_sign_request(paramsToSign, process.env.CLOUDINARY_SECRET_KEY)
    return NextResponse.json({ signature })
  } catch (error) {
    return catchError(error)
  }
}
