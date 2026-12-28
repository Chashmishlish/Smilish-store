import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductModel from "@/models/Product.model";
import ProductTypeModel from "@/models/ProductType.model";
import { z } from "zod";

const deleteSchema = z.object({
    ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
    deleteType: z.enum(["SD", "RSD"]),
});

export async function PUT(request) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        const parsed = deleteSchema.safeParse(await request.json());
        if (!parsed.success) return response(false, 400, "Invalid product type operation.");

        await connectDB();
        const ids = [...new Set(parsed.data.ids)];
        const expectedDeletedAt = parsed.data.deleteType === "SD" ? null : { $ne: null };
        const types = await ProductTypeModel.find({
            _id: { $in: ids },
            deletedAt: expectedDeletedAt,
        }).select("_id slug").lean();
        if (types.length !== ids.length) {
            return response(false, 404, "One or more product types were not found in the expected state.");
        }

        if (parsed.data.deleteType === "SD") {
            const referenced = await ProductModel.exists({
                productType: { $in: types.map((type) => type.slug) },
            });
            if (referenced) {
                return response(false, 409, "This product type is assigned to a product. Archive it instead.");
            }
            await ProductTypeModel.updateMany(
                { _id: { $in: ids }, deletedAt: null },
                { $set: { deletedAt: new Date() } }
            );
        } else {
            await ProductTypeModel.updateMany(
                { _id: { $in: ids }, deletedAt: { $ne: null } },
                { $set: { deletedAt: null } }
            );
        }
        return response(true, 200, parsed.data.deleteType === "SD" ? "Product types moved to trash." : "Product types restored.");
    } catch (error) {
        return catchError(error);
    }
}

export async function DELETE() {
    return response(false, 405, "Permanent product type deletion is disabled.");
}
