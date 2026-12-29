import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import CategoryModel from '@/models/Category.model'
import { z } from 'zod'

const schema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
  sortOrder: z.number().int().min(0).max(1000000),
})

export async function PATCH(request) {
  try {
    const auth = await isAuthenticated('admin')
    if (!auth.isAuth) return response(false, 403, 'Unauthorized.')

    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) return response(false, 400, 'Enter a whole display order of 0 or more.')

    await connectDB()
    const category = await CategoryModel.findOneAndUpdate(
      { _id: parsed.data.id, deletedAt: null, parentCategory: { $ne: null } },
      { $set: { sortOrder: parsed.data.sortOrder } },
      { new: true }
    ).select('_id sortOrder')

    if (!category) return response(false, 404, 'Sub-category not found.')
    return response(true, 200, 'Display order updated.', category)
  } catch (error) {
    return catchError(error)
  }
}
