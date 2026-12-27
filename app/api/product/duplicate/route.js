import { randomBytes } from "crypto";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import ProductModel from "@/models/Product.model";
import ProductVariantModel from "@/models/ProductVariant.model";
import { z } from "zod";

export async function POST(request) {
  let duplicateProductId;
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }).safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid product ID.");

    await connectDB();
    const source = await ProductModel.findOne({ _id: parsed.data.id, deletedAt: null }).lean();
    if (!source) return response(false, 404, "Product not found.");

    const slugBase = `${source.slug.slice(0, 165)}-copy`;
    let slug = slugBase;
    let suffix = 2;
    while (await ProductModel.exists({ slug })) {
      slug = `${slugBase.slice(0, 175)}-${suffix++}`;
    }

    const duplicate = await ProductModel.create({
      name: `${source.name} Copy`,
      slug,
      category: source.category,
      mrp: source.mrp,
      sellingPrice: source.sellingPrice,
      discountPercentage: source.discountPercentage,
      discountType: source.discountType,
      discountValue: source.discountValue,
      discountStartsAt: source.discountStartsAt,
      discountEndsAt: source.discountEndsAt,
      productType: source.productType,
      optionGroups: source.optionGroups || [],
      sizeChart: source.sizeChart,
      media: source.media,
      description: source.description,
      status: "draft",
      deletedAt: null,
    });
    duplicateProductId = duplicate._id;

    const sourceVariants = await ProductVariantModel.find({ product: source._id, deletedAt: null }).lean();
    if (sourceVariants.length) {
      const variants = sourceVariants.map((variant) => ({
        product: duplicate._id,
        color: variant.color,
        size: variant.size,
        optionValues: variant.optionValues || [],
        priceOverride: variant.priceOverride ?? true,
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        discountPercentage: variant.discountPercentage,
        discountType: variant.discountType,
        discountValue: variant.discountValue,
        discountStartsAt: variant.discountStartsAt,
        discountEndsAt: variant.discountEndsAt,
        sku: `${variant.sku.slice(0, 78)}-COPY-${randomBytes(4).toString("hex").toUpperCase()}`,
        media: variant.media || [],
        status: "draft",
        deletedAt: null,
      }));
      await ProductVariantModel.insertMany(variants, { ordered: true });
    }

    return response(true, 201, "Product duplicated as a draft.", { _id: duplicate._id });
  } catch (error) {
    if (duplicateProductId) {
      await ProductVariantModel.updateMany(
        { product: duplicateProductId, deletedAt: null },
        { $set: { deletedAt: new Date() } }
      );
      await ProductModel.updateOne(
        { _id: duplicateProductId },
        { $set: { deletedAt: new Date(), status: "draft" } }
      );
    }
    return catchError(error);
  }
}
