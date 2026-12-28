import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductModel from "@/models/Product.model";

export async function GET() {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    await connectDB();
    const products = await ProductModel.find({
      deletedAt: null,
      status: { $ne: "archived" },
    }).select("_id name slug optionGroups status").sort({ name: 1 }).maxTimeMS(10000).lean();
    const productOptions = products.map((product) => ({
      _id: product._id,
      name: product.name,
      slug: product.slug,
      optionGroups: product.optionGroups || [],
      status: product.status || "published",
    }));
    return response(true, 200, "Products found.", productOptions);
  } catch (error) {
    if (error?.code === 50 || error?.codeName === "MaxTimeMSExpired") {
      return response(false, 504, "The product list query timed out. Please try again.");
    }
    return catchError(error);
  }
}
