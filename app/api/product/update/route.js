import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductModel from "@/models/Product.model";
import ProductVariantModel from "@/models/ProductVariant.model";
import { encode } from "entities";
import { productInputSchema } from "@/lib/productSchemas";
import { calculateProductPrice } from "@/lib/productPricing";
import { isVariantCombinationValid } from "@/lib/productSchemas";
import MediaModel from "@/models/Media.model";
import SizeChartModel from "@/models/SizeChart.model";
import ProductTypeModel from "@/models/ProductType.model";

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) {
      return response(false, 403, "Unauthorized.");
    }

    await connectDB();
    const payload = await request.json();

    const validate = productInputSchema.safeParse(payload);
    if (!validate.success) {
      return response(false, 400, "Invalid or missing field.", validate.error);
    }

    const validatedData = validate.data;
    if (!validatedData._id) {
      return response(false, 400, "Product ID is required.");
    }
    const mediaCount = await MediaModel.countDocuments({ _id: { $in: validatedData.media } });
    if (mediaCount !== validatedData.media.length) {
      return response(false, 400, "One or more product images are unavailable.");
    }
    if (validatedData.sizeChart && !await SizeChartModel.exists({
      _id: validatedData.sizeChart,
      deletedAt: null,
    })) {
      return response(false, 400, "The selected size chart is unavailable.");
    }
    const price = calculateProductPrice(validatedData);

    const getProduct = await ProductModel.findOne({
      deletedAt: null,
      _id: validatedData._id,
    });
    if (!getProduct) {
      return response(false, 404, "Data not found.");
    }
    const existingProductType = getProduct.productType || "custom";
    const productTypeChanged = validatedData.productType !== existingProductType;
    if (productTypeChanged) {
      const managedType = await ProductTypeModel.exists({
        slug: validatedData.productType,
        status: "published",
        isVisible: true,
        deletedAt: null,
      });
      if (!managedType) {
        return response(false, 400, "Choose a published, visible product type.");
      }
    }
    const storedOptionGroups = (getProduct.optionGroups || []).map((group) => ({
      key: group.key,
      label: group.label,
      values: [...group.values],
    }));
    const optionsChanged = JSON.stringify(validatedData.optionGroups) !==
      JSON.stringify(storedOptionGroups);
    if (validatedData.status === "published" &&
        (getProduct.status === "draft" || getProduct.status === "archived" || optionsChanged)) {
      const activeVariants = await ProductVariantModel.find({
        product: getProduct._id,
        deletedAt: null,
        status: { $nin: ["draft", "archived"] },
      }).select("optionValues color size").lean();
      if (!activeVariants.some((variant) => isVariantCombinationValid(validatedData, variant))) {
        return response(false, 409, "Add at least one active variant before publishing this product.");
      }
    }

     // Check duplicate slug
    const slugExists = await ProductModel.findOne({
      slug: validatedData.slug,
      _id: { $ne: getProduct._id }
    });
    if (slugExists) return response(false, 400, "Duplicate field: slug.");

    getProduct.name = validatedData.name;
    getProduct.slug = validatedData.slug;
    getProduct.category = validatedData.category;
    // getProduct.subCategory = validatedData.subCategory;
    Object.assign(getProduct, price);
    if (getProduct.productType || productTypeChanged) {
      getProduct.productType = validatedData.productType;
    }
    getProduct.optionGroups = validatedData.optionGroups;
    getProduct.sizeChart = validatedData.sizeChart || undefined;
    getProduct.status = validatedData.status;
    getProduct.media = validatedData.media;
    getProduct.description = encode(validatedData.description);
 
    await getProduct.save();
    return response(true, 200, "Product Updated successfully.");
  } catch (error) {
    return catchError(error);
  }
}
