import { isAuthenticated } from "@/lib/authentication"
import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import { zSchema } from "@/lib/zodSchema"
import CategoryModel from "@/models/Category.model"
import MediaModel from "@/models/Media.model"
import { z } from "zod"
import { isVideoMediaUrl } from "@/lib/media"

export async function PUT(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) {
      return response(false, 403, 'Unauthorized.')
    }

    await connectDB()
    const payload = await request.json()
    const schema = zSchema.pick({ _id: true, name: true, slug: true }).extend({
      department: z.enum(['men', 'women', 'unisex']).default('unisex'),
      parentCategory: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
      image: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
      isVisible: z.boolean().optional(),
      sortOrder: z.number().int().min(0).optional(),
    })

    const validate = schema.safeParse(payload)
    if (!validate.success) {
      return response(false, 400, 'Invalid or missing field.', validate.error)
    }

    const { _id, name, slug, department, parentCategory, image, isVisible, sortOrder } = validate.data

    const getCategory = await CategoryModel.findOne({ deletedAt: null, _id })
    if(!getCategory) {
      return response(false, 404, 'Data not found.')
    }
    let selectedDepartment = department
    let parentId = null
    if (parentCategory) {
      if (parentCategory === _id) return response(false, 400, 'A category cannot be its own parent.')
      const hasChildren = await CategoryModel.exists({ parentCategory: _id })
      if (hasChildren) return response(false, 400, "Move this category's subcategories first.")
      const parent = await CategoryModel.findOne({ _id: parentCategory, deletedAt: null })
      if (!parent) return response(false, 400, 'Parent category was not found.')
      if (parent.parentCategory) return response(false, 400, 'Choose a top-level category as the parent.')
      parentId = parent._id
      selectedDepartment = parent.department
    }
    if (image) {
      const media = await MediaModel.findOne({ _id: image, deletedAt: null }).select('secure_url')
      if (!media) return response(false, 400, 'Selected category image was not found.')
      if (isVideoMediaUrl(media.secure_url)) {
        return response(false, 400, 'Category artwork must be an image, not a video.')
      }
    }
    getCategory.name = name
    getCategory.slug = slug
    getCategory.department = selectedDepartment
    getCategory.parentCategory = parentId
    if (image !== undefined) getCategory.image = image || null
    if (isVisible !== undefined) getCategory.isVisible = isVisible
    if (sortOrder !== undefined) getCategory.sortOrder = sortOrder
    await getCategory.save()
    if (!parentId) {
      await CategoryModel.updateMany(
        { parentCategory: getCategory._id },
        { department: selectedDepartment }
      )
    }
    return response(true, 200, 'Category Updated successfully.')

  } catch (error) {
    return catchError(error)

  }
}