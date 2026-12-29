import { isAuthenticated } from '@/lib/authentication'
import cloudinary from '@/lib/cloudinary'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import UserModel from '@/models/user.model'

const readText = (formData, key, fallback = '') => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : fallback
}

export async function PUT(request) {
  try {
    const auth = await isAuthenticated('user')
    if (!auth.isAuth) return response(false, 401, 'Please sign in to save your profile.')

    await connectDB()
    const formData = await request.formData()
    const user = await UserModel.findOne({ _id: auth.userId, deletedAt: null }).select('_id name email phone address avatar checkoutDetails')
    if (!user) return response(false, 404, 'User not found.')

    const name = readText(formData, 'name', user.name)
    const phone = readText(formData, 'phone', user.phone || '')
    const profileAddress = readText(formData, 'checkoutAddress') || readText(formData, 'address', user.address || '')
    const checkoutDetails = {
      firstName: readText(formData, 'checkoutFirstName', user.checkoutDetails?.firstName || ''),
      lastName: readText(formData, 'checkoutLastName', user.checkoutDetails?.lastName || ''),
      phone: readText(formData, 'checkoutPhone', phone),
      altPhone: readText(formData, 'checkoutAltPhone', user.checkoutDetails?.altPhone || ''),
      address: profileAddress,
      apartment: readText(formData, 'checkoutApartment', user.checkoutDetails?.apartment || ''),
      street: readText(formData, 'checkoutStreet', user.checkoutDetails?.street || ''),
      country: readText(formData, 'checkoutCountry', user.checkoutDetails?.country || 'Pakistan'),
      state: readText(formData, 'checkoutState', user.checkoutDetails?.state || ''),
      city: readText(formData, 'checkoutCity', user.checkoutDetails?.city || ''),
      pincode: readText(formData, 'checkoutPincode', user.checkoutDetails?.pincode || ''),
      landmark: readText(formData, 'checkoutLandmark', user.checkoutDetails?.landmark || ''),
    }

    const setFields = {
      name,
      phone,
      address: profileAddress,
      ...Object.fromEntries(Object.entries(checkoutDetails).map(([key, value]) => [`checkoutDetails.${key}`, value])),
    }
    let updatedUser = await UserModel.findOneAndUpdate(
      { _id: user._id, deletedAt: null },
      { $set: setFields },
      { new: true, runValidators: true }
    ).select('_id role name email phone address avatar checkoutDetails')

    const file = formData.get('file')
    let message = 'Profile and delivery details saved.'
    if (file && typeof file.arrayBuffer === 'function' && file.size > 0) {
      if (!file.type?.startsWith('image/') || file.size > 5 * 1024 * 1024) {
        message = 'Profile and delivery details saved. Choose an image under 5 MB to update your photo.'
      } else {
        try {
          const fileBuffer = await file.arrayBuffer()
          const uploadFile = await cloudinary.uploader.upload(
            `data:${file.type};base64,${Buffer.from(fileBuffer).toString('base64')}`,
            { upload_preset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET, folder: 'users' }
          )
          const oldPublicId = updatedUser.avatar?.public_id
          updatedUser = await UserModel.findByIdAndUpdate(
            updatedUser._id,
            { $set: { avatar: { url: uploadFile.secure_url, public_id: uploadFile.public_id } } },
            { new: true }
          ).select('_id role name email phone address avatar checkoutDetails')
          if (oldPublicId) await cloudinary.api.delete_resources([oldPublicId]).catch(() => {})
        } catch (avatarError) {
          console.error('Profile photo upload failed:', avatarError?.name || 'UnknownError', avatarError?.message || '')
          message = 'Profile and delivery details saved. The profile photo could not be uploaded.'
        }
      }
    }

    return response(true, 200, message, {
      _id: updatedUser._id.toString(),
      role: updatedUser.role,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      address: updatedUser.address,
      checkoutDetails: updatedUser.checkoutDetails,
      avatar: updatedUser.avatar,
    })
  } catch (error) {
    return catchError(error)
  }
}
