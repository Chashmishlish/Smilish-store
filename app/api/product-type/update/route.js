import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductTypeModel from "@/models/ProductType.model";
import { productTypeUpdateSchema } from "@/lib/productTypeSchemas";

export async function PUT(request) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        const parsed = productTypeUpdateSchema.safeParse(await request.json());
        if (!parsed.success) return response(false, 400, "Provide a valid product type ID and name.", parsed.error);

        await connectDB();
        const updated = await ProductTypeModel.findOneAndUpdate(
            { _id: parsed.data._id, deletedAt: null },
            { $set: { name: parsed.data.name } },
            { new: true, runValidators: true }
        ).select("_id name slug");
        if (!updated) return response(false, 404, "Product type not found.");
        return response(true, 200, "Product type updated.", { _id: updated._id, slug: updated.slug });
    } catch (error) {
        return catchError(error);
    }
}
