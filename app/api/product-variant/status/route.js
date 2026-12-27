import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import ProductVariantModel from "@/models/ProductVariant.model";
import { z } from "zod";

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = z.object({
      ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
      status: z.enum(["draft", "published", "archived"]),
    }).safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid variant status.");

    await connectDB();
    const result = await ProductVariantModel.updateMany(
      { _id: { $in: parsed.data.ids }, deletedAt: null },
      { $set: { status: parsed.data.status } }
    );
    if (!result.matchedCount) return response(false, 404, "Variants not found.");
    return response(true, 200, `Variants set to ${parsed.data.status}.`);
  } catch (error) {
    return catchError(error);
  }
}
