import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import ProductModel from "@/models/Product.model";
import ProductVariantModel from "@/models/ProductVariant.model";
import { z } from "zod";
import mongoose from "mongoose";
import { isVariantCombinationValid } from "@/lib/productSchemas";

const schema = z.object({
  ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
  status: z.enum(["draft", "published", "archived"]),
});

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid product status.", parsed.error);

    await connectDB();
    const { ids, status } = parsed.data;
    if (status === "published") {
      const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));
      const products = await ProductModel.find({ _id: { $in: objectIds }, deletedAt: null })
        .select("_id optionGroups").lean();
      const variants = await ProductVariantModel.find({
        product: { $in: objectIds },
        deletedAt: null,
        status: { $nin: ["draft", "archived"] },
      }).select("product optionValues color size").lean();
      const variantsByProduct = new Map();
      variants.forEach((variant) => {
        const key = String(variant.product);
        variantsByProduct.set(key, [...(variantsByProduct.get(key) || []), variant]);
      });
      const publishable = new Set(products.filter((product) =>
        (variantsByProduct.get(String(product._id)) || []).some((variant) =>
          isVariantCombinationValid(product, variant)
        )
      ).map((product) => String(product._id)));
      const missing = ids.filter((id) => !publishable.has(id.toLowerCase()));
      if (missing.length) {
        return response(false, 409, "Add at least one active variant before publishing each product.");
      }
    }

    const result = await ProductModel.updateMany(
      { _id: { $in: ids }, deletedAt: null },
      { $set: { status } }
    );
    if (!result.matchedCount) return response(false, 404, "Products not found.");
    return response(true, 200, status === "archived" ? "Products archived." : `Products set to ${status}.`);
  } catch (error) {
    return catchError(error);
  }
}
