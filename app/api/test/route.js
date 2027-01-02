import { connectDB } from "@/lib/databaseConnection"
import { catchError, response } from "@/lib/helperFunction"

export async function GET() {
    if (process.env.NODE_ENV === "production") {
        return response(false, 404, "Not found.")
    }

    try {
        await connectDB()
        return response(true, 200, "Connection successful!")
    } catch (error) {
        return catchError(error)
    }
}
