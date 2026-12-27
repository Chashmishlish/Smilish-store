import { isAuthenticated } from "@/lib/authentication"
import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import { zSchema } from "@/lib/zodSchema"
import CategoryModel from "@/models/Category.model"
import MediaModel from "@/models/Media.model"
import { z } from "zod"
import { isVideoMediaUrl } from "@/lib/media"

export async function POST(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) {
            return response(false, 403, 'Unauthorized.')
        }

        await connectDB()
        const payload = await request.json()
        const schema = zSchema.pick({ name: true, slug: true }).extend({
          parentCategory: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
          image: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
          isVisible: z.boolean().default(true),
          showInNavigation: z.boolean().default(true),
          status: z.enum(['draft', 'published']).default('published'),
          sortOrder: z.number().int().min(0).default(0),
        })

          const validate = schema.safeParse(payload)
          if(!validate.success){
            return response(false, 400, 'Invalid or missing field.', validate.error)
          }

          const { name, slug, parentCategory, image, isVisible, showInNavigation, status, sortOrder } = validate.data
          let parentId = null
          if (parentCategory) {
            const parent = await CategoryModel.findOne({ _id: parentCategory, deletedAt: null })
            if (!parent) return response(false, 400, 'Parent category was not found.')
            parentId = parent._id
          }
          if (image) {
            const media = await MediaModel.findOne({ _id: image, deletedAt: null }).select('secure_url')
            if (!media) return response(false, 400, 'Selected category image was not found.')
            if (isVideoMediaUrl(media.secure_url)) {
              return response(false, 400, 'Category artwork must be an image, not a video.')
            }
          }
          const newCategory = new CategoryModel({
            name,
            slug,
            parentCategory: parentId,
            image: image || null,
            isVisible,
            showInNavigation,
            status,
            sortOrder,
          })

          await newCategory.save()
           return response(true, 200, 'Category added successfully.')

    } catch (error) {
        return catchError(error)

    }
}