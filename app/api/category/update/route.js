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
      parentCategory: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
      image: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
      isVisible: z.boolean().optional(),
      showInNavigation: z.boolean().optional(),
      status: z.enum(['draft', 'published']).optional(),
      sortOrder: z.number().int().min(0).optional(),
    })

    const validate = schema.safeParse(payload)
    if (!validate.success) {
      return response(false, 400, 'Invalid or missing field.', validate.error)
    }

    const { _id, name, slug, parentCategory, image, isVisible, showInNavigation, status, sortOrder } = validate.data

    const getCategory = await CategoryModel.findOne({ deletedAt: null, _id })
    if(!getCategory) {
      return response(false, 404, 'Data not found.')
    }
    let parentId = parentCategory === undefined
      ? getCategory.parentCategory
      : parentCategory || null
    if (parentId) {
      let ancestorId = parentId
      const visited = new Set()
      while (ancestorId) {
        const ancestorKey = String(ancestorId)
        if (ancestorKey === String(_id)) {
          return response(false, 400, 'A category cannot be moved beneath itself or one of its descendants.')
        }
        if (visited.has(ancestorKey)) {
          return response(false, 409, 'The selected parent already belongs to a circular category hierarchy.')
        }
        visited.add(ancestorKey)
        const ancestor = await CategoryModel.findOne({
          _id: ancestorId,
          deletedAt: null,
        }).select('_id parentCategory').lean()
        if (!ancestor) return response(false, 400, 'Parent category was not found or is in trash.')
        ancestorId = ancestor.parentCategory
      }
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
    getCategory.parentCategory = parentId
    if (image !== undefined) getCategory.image = image || null
    if (isVisible !== undefined) getCategory.isVisible = isVisible
    if (showInNavigation !== undefined) getCategory.showInNavigation = showInNavigation
    if (status !== undefined) getCategory.status = status
    if (sortOrder !== undefined) getCategory.sortOrder = sortOrder
    await getCategory.save()
    return response(true, 200, 'Category Updated successfully.')

  } catch (error) {
    return catchError(error)

  }
}