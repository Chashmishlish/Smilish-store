import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import CategoryModel from '@/models/Category.model'
import { isValidObjectId } from 'mongoose'
import { z } from 'zod'

const statusSchema = z.object({
    ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
    status: z.enum(['draft', 'published']),
})

export async function PATCH(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) return response(false, 403, 'Unauthorized.')

        const parsed = statusSchema.safeParse(await request.json())
        if (!parsed.success || !parsed.data.ids.every(isValidObjectId)) {
            return response(false, 400, 'Provide category IDs and a valid publication status.')
        }

        await connectDB()
        const ids = [...new Set(parsed.data.ids)]
        const categories = await CategoryModel.find({
            _id: { $in: ids },
            deletedAt: null,
        }).select('_id').lean()

        if (categories.length !== ids.length) {
            return response(false, 404, 'One or more active categories were not found.')
        }

        await CategoryModel.updateMany(
            { _id: { $in: ids }, deletedAt: null },
            { $set: { status: parsed.data.status } }
        )

        return response(
            true,
            200,
            parsed.data.status === 'published' ? 'Category published.' : 'Category saved as draft.'
        )
    } catch (error) {
        return catchError(error)
    }
}
