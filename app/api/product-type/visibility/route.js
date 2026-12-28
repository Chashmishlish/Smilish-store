import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductTypeModel from "@/models/ProductType.model";
import { z } from "zod";

const visibilitySchema = z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
    isVisible: z.boolean(),
});

export async function PUT(request) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        const parsed = visibilitySchema.safeParse(await request.json());
        if (!parsed.success) return response(false, 400, "Provide a valid visibility value.");

        await connectDB();
        const updated = await ProductTypeModel.findOneAndUpdate(
            { _id: parsed.data.id, deletedAt: null },
            { $set: { isVisible: parsed.data.isVisible } },
            { new: true }
        );
        if (!updated) return response(false, 404, "Product type not found.");
        return response(true, 200, parsed.data.isVisible ? "Product type shown." : "Product type hidden.");
    } catch (error) {
        return catchError(error);
    }
}
