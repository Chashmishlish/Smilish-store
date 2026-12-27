import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import { getPublicCategories } from '@/lib/categoryVisibility'

export async function GET() {
    try {
        await connectDB()
        const categories = await getPublicCategories({ populateImage: true, navigationOnly: true })
        return response(true, 200, 'Categories loaded.', categories)
    } catch (error) {
        return catchError(error)
    }
}
