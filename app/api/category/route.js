import { catchError } from "@/lib/helperFunction"
import { NextResponse } from "next/server"
import { isAuthenticated } from "@/lib/authentication"
import { connectDB } from "@/lib/databaseConnection"
import { response } from "@/lib/helperFunction"
import CategoryModel from "@/models/Category.model"


export async function GET(request) {
    try {
        const auth = await isAuthenticated('admin')
        if (!auth.isAuth) {
            return response(false, 403, 'Unauthorized.')
        }

        await connectDB()

        const searchParams = request.nextUrl.searchParams

        // Extract query parameters
        const requestedStart = Number.parseInt(searchParams.get('start') || '0', 10)
        const requestedSize = Number.parseInt(searchParams.get('size') || '10', 10)
        const start = Number.isFinite(requestedStart) ? Math.max(0, requestedStart) : 0
        const size = Number.isFinite(requestedSize) ? Math.min(1000000, Math.max(1, requestedSize)) : 10
        const filters = JSON.parse(searchParams.get('filters') || "[]" )
        const globalFilter = searchParams.get('globalFilter') || "" 
        const sorting = JSON.parse(searchParams.get('sorting') || "[]" )
        const deleteType = searchParams.get('deleteType') 
        const rootOnly = searchParams.get('rootOnly') === 'true'
        const childOnly = searchParams.get('childOnly') === 'true'

        // Build match query
        let matchQuery = { deletedAt: null }
        if(deleteType === 'SD'){
            matchQuery = {deletedAt: null}
        }else if (deleteType === 'PD') {
            matchQuery = {deletedAt: { $ne: null} }
        }
        if (rootOnly) matchQuery.parentCategory = null
        if (childOnly) matchQuery.parentCategory = { $ne: null }

        // Global search
        if (globalFilter){
            matchQuery ["$or"] = [
                {name: {$regex: globalFilter, $options: 'i'}},
                {slug: {$regex: globalFilter, $options: 'i'}}
            ]
        }

        // column filteration
        filters.forEach(filter => {
            if (filter.id === 'sortOrder') {
                const sortOrder = Number(filter.value)
                if (Number.isInteger(sortOrder) && sortOrder >= 0) matchQuery.sortOrder = sortOrder
            } else if (filter.id === 'isVisible') {
                if (filter.value === 'true' || filter.value === 'false') {
                    matchQuery.isVisible = filter.value === 'true'
                }
            } else if (filter.id === 'status') {
                if (['draft', 'published'].includes(filter.value)) matchQuery.status = filter.value
            } else if (['name', 'slug'].includes(filter.id)) {
                matchQuery[filter.id] = {$regex: filter.value, $options: 'i'}
            }
        });

        // sorting 
        let sortQuery = {}
        sorting.forEach(sort => {
            if (['name', 'slug', 'status', 'sortOrder', 'isVisible', 'createdAt', 'updatedAt'].includes(sort.id)) {
                sortQuery[sort.id] = sort.desc ? -1 : 1
            }
        });

        // Aggregation pipeline
        const aggregatePipeline = [
            {$match: matchQuery},
            {$sort: Object.keys(sortQuery).length ? sortQuery: { parentCategory: 1, sortOrder: 1, name: 1 } },
            {$skip: start},
            {$limit: size},
            {
                $lookup: {
                    from: 'medias',
                    localField: 'image',
                    foreignField: '_id',
                    as: 'categoryImage',
                },
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    slug: 1,
                    parentCategory: 1,
                    image: { $arrayElemAt: ['$categoryImage', 0] },
                    isVisible: { $ifNull: ['$isVisible', true] },
                    showInNavigation: { $ifNull: ['$showInNavigation', true] },
                    status: { $ifNull: ['$status', 'published'] },
                    sortOrder: { $ifNull: ['$sortOrder', 0] },
                    createdAt: 1,
                    updatedAt: 1,
                    deletedAt: 1
                }
            }
        ]

        // Execute query
        const getCategory = await CategoryModel.aggregate(aggregatePipeline)

        // Get total row count
        const totalRowCount = await CategoryModel.countDocuments(matchQuery)

        return NextResponse.json({
            success: true,  // product>add>page.jsx => if(getCategory && getCategory.success){...
            data: getCategory,
            meta: {totalRowCount }
        })

    
    } catch (error) {
        return catchError(error)
    }
}