import { randomBytes } from "crypto";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import ProductVariantModel from "@/models/ProductVariant.model";
import { z } from "zod";

export async function POST(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }).safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid variant ID.");

    await connectDB();
    const source = await ProductVariantModel.findOne({ _id: parsed.data.id, deletedAt: null }).lean();
    if (!source) return response(false, 404, "Variant not found.");

    const duplicate = await ProductVariantModel.create({
      product: source.product,
      color: source.color,
      size: source.size,
      optionValues: source.optionValues || [],
      priceOverride: source.priceOverride ?? true,
      mrp: source.mrp,
      sellingPrice: source.sellingPrice,
      discountPercentage: source.discountPercentage,
      discountType: source.discountType,
      discountValue: source.discountValue,
      discountStartsAt: source.discountStartsAt,
      discountEndsAt: source.discountEndsAt,
      sku: `${source.sku.slice(0, 78)}-COPY-${randomBytes(4).toString("hex").toUpperCase()}`,
      media: source.media || [],
      status: "draft",
      deletedAt: null,
    });
    return response(true, 201, "Variant duplicated as a draft.", { _id: duplicate._id });
  } catch (error) {
    return catchError(error);
  }
}
