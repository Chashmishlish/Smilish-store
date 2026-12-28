import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductTypeModel from "@/models/ProductType.model";
import { isValidObjectId } from "mongoose";

export async function GET(_request, { params }) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        const { id } = await params;
        if (!isValidObjectId(id)) return response(false, 400, "Invalid product type ID.");

        await connectDB();
        const productType = await ProductTypeModel.findOne({ _id: id, deletedAt: null })
            .select("_id name slug status isVisible")
            .lean();
        if (!productType) return response(false, 404, "Product type not found.");
        return response(true, 200, "Product type found.", productType);
    } catch (error) {
        return catchError(error);
    }
}
