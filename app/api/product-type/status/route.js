import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductTypeModel from "@/models/ProductType.model";
import { z } from "zod";

const statusSchema = z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
    status: z.enum(["draft", "published", "archived"]),
});

export async function PUT(request) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        const parsed = statusSchema.safeParse(await request.json());
        if (!parsed.success) return response(false, 400, "Provide a valid product type status.");

        await connectDB();
        const updated = await ProductTypeModel.findOneAndUpdate(
            { _id: parsed.data.id, deletedAt: null },
            { $set: { status: parsed.data.status } },
            { new: true }
        );
        if (!updated) return response(false, 404, "Product type not found.");
        const message = {
            draft: "Product type unpublished.",
            published: "Product type published.",
            archived: "Product type archived.",
        }[parsed.data.status];
        return response(true, 200, message);
    } catch (error) {
        return catchError(error);
    }
}
