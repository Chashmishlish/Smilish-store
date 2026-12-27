import CategoryModel from '@/models/Category.model'

export async function getPublicCategories({ populateImage = false, navigationOnly = false } = {}) {
    const filter = {
        deletedAt: null,
        isVisible: { $ne: false },
        status: { $ne: 'draft' },
    }
    if (navigationOnly) filter.showInNavigation = { $ne: false }

    let query = CategoryModel.find(filter)
        .select('_id name slug parentCategory image isVisible showInNavigation status sortOrder')
        .sort({ sortOrder: 1, name: 1, _id: 1 })

    if (populateImage) {
        query = query.populate({
            path: 'image',
            select: '_id secure_url alt',
            match: { deletedAt: null },
        })
    }

    const categories = await query.lean()
    const categoriesById = new Map(categories.map((category) => [String(category._id), category]))

    const hasVisibleAncestors = (category, visited = new Set()) => {
        const categoryId = String(category._id)
        if (visited.has(categoryId)) return false
        visited.add(categoryId)

        if (!category.parentCategory) return true

        const parent = categoriesById.get(String(category.parentCategory))
        return Boolean(parent && hasVisibleAncestors(parent, visited))
    }

    return categories.filter((category) => hasVisibleAncestors(category))
}

export function getPublicCategoryDescendantIds(categories, categoryIds) {
    const includedIds = new Set(categoryIds.map(String))
    let changed = true

    while (changed) {
        changed = false
        for (const category of categories) {
            if (
                category.parentCategory &&
                includedIds.has(String(category.parentCategory)) &&
                !includedIds.has(String(category._id))
            ) {
                includedIds.add(String(category._id))
                changed = true
            }
        }
    }

    return categories
        .filter((category) => includedIds.has(String(category._id)))
        .map((category) => category._id)
}
