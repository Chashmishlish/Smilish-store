import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductTypeModel from "@/models/ProductType.model";

export async function GET() {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        await connectDB();
        const types = await ProductTypeModel.find({ deletedAt: null })
            .select("_id name slug status isVisible createdAt updatedAt")
            .sort({ name: 1 })
            .lean();
        return response(true, 200, "Product types exported.", types);
    } catch (error) {
        return catchError(error);
    }
}
