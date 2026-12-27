import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"
import { getPublicCategories } from "@/lib/categoryVisibility"

export async function GET() {
    try {
        await connectDB()

        const getCategory = await getPublicCategories()
        return response(true, 200, 'Category found.', getCategory)

    } catch (error) {
        return catchError(error)
    }
}