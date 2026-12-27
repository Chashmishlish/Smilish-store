import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import { isAuthenticated } from "@/lib/authentication"
import CategoryModel from "@/models/Category.model"
import ProductModel from "@/models/Product.model"
import { isValidObjectId } from "mongoose"

const validateIds = (ids) =>
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.every((id) => typeof id === 'string' && isValidObjectId(id))

export async function PUT(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) {
            return response(false, 403, 'Unauthorized.')
        }

        await connectDB()
        const { ids, deleteType } = await request.json()

        if (!validateIds(ids)) {
            return response(false, 400, 'Invalid or empty ID list.')
        }
        if (!['SD', 'RSD'].includes(deleteType)) {
            return response(false, 400, 'Delete type should be SD or RSD.')
        }

        const uniqueIds = [...new Set(ids)]
        const expectedDeletedAt = deleteType === 'SD' ? null : { $ne: null }
        const categories = await CategoryModel.find({
            _id: { $in: uniqueIds },
            deletedAt: expectedDeletedAt,
        }).select('_id parentCategory').lean()

        if (categories.length !== uniqueIds.length) {
            return response(false, 404, 'One or more categories were not found in the expected state.')
        }

        if (deleteType === 'SD') {
            const activeChildren = await CategoryModel.exists({
                parentCategory: { $in: uniqueIds },
                deletedAt: null,
                _id: { $nin: uniqueIds },
            })
            if (activeChildren) {
                return response(false, 409, "Move or select this category's active subcategories first.")
            }

            await CategoryModel.updateMany(
                { _id: { $in: uniqueIds }, deletedAt: null },
                { $set: { deletedAt: new Date() } }
            )
        } else {
            const parentIds = categories
                .map((category) => category.parentCategory)
                .filter((parentId) => parentId && !uniqueIds.includes(String(parentId)))

            if (parentIds.length) {
                const activeParents = await CategoryModel.find({
                    _id: { $in: parentIds },
                    deletedAt: null,
                }).select('_id').lean()
                if (activeParents.length !== new Set(parentIds.map(String)).size) {
                    return response(false, 409, 'Restore the parent category before restoring this subcategory.')
                }
            }

            await CategoryModel.updateMany(
                { _id: { $in: uniqueIds }, deletedAt: { $ne: null } },
                { $set: { deletedAt: null } }
            )
        }

        return response(true, 200, deleteType === 'SD' ? 'Categories moved to trash.' : 'Categories restored.')
    } catch (error) {
        return catchError(error)
    }
}

export async function DELETE(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) {
            return response(false, 403, 'Unauthorized.')
        }

        await connectDB()
        const { ids, deleteType } = await request.json()

        if (!validateIds(ids)) {
            return response(false, 400, 'Invalid or empty ID list.')
        }
        if (deleteType !== 'PD') {
            return response(false, 400, 'Delete type should be PD for permanent deletion.')
        }

        const uniqueIds = [...new Set(ids)]
        const trashedCategories = await CategoryModel.find({
            _id: { $in: uniqueIds },
            deletedAt: { $ne: null },
        }).select('_id').lean()

        if (trashedCategories.length !== uniqueIds.length) {
            return response(false, 409, 'Only categories in trash can be permanently deleted.')
        }

        const remainingChildren = await CategoryModel.exists({
            parentCategory: { $in: uniqueIds },
            _id: { $nin: uniqueIds },
        })
        if (remainingChildren) {
            return response(false, 409, "Permanently delete or move this category's subcategories first.")
        }

        const assignedProducts = await ProductModel.exists({ category: { $in: uniqueIds } })
        if (assignedProducts) {
            return response(false, 409, 'This category is assigned to products. Product assignments must be removed before permanent deletion.')
        }

        await CategoryModel.deleteMany({
            _id: { $in: uniqueIds },
            deletedAt: { $ne: null },
        })

        return response(true, 200, 'Categories permanently deleted.')
    } catch (error) {
        return catchError(error)
    }
}
