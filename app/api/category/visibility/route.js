import { isAuthenticated } from '@/lib/authentication'
import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import CategoryModel from '@/models/Category.model'
import { isValidObjectId } from 'mongoose'

export async function PATCH(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) return response(false, 403, 'Unauthorized.')

        await connectDB()
        const { ids, isVisible } = await request.json()

        if (
            !Array.isArray(ids) ||
            ids.length === 0 ||
            !ids.every((id) => typeof id === 'string' && isValidObjectId(id)) ||
            typeof isVisible !== 'boolean'
        ) {
            return response(false, 400, 'Provide category IDs and a visibility value.')
        }

        const uniqueIds = [...new Set(ids)]
        const activeCategories = await CategoryModel.find({
            _id: { $in: uniqueIds },
            deletedAt: null,
        }).select('_id').lean()

        if (activeCategories.length !== uniqueIds.length) {
            return response(false, 404, 'One or more active categories were not found.')
        }

        await CategoryModel.updateMany(
            { _id: { $in: uniqueIds }, deletedAt: null },
            { $set: { isVisible } }
        )

        return response(true, 200, isVisible ? 'Category shown.' : 'Category hidden.')
    } catch (error) {
        return catchError(error)
    }
}
