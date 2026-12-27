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
    }).select("_id name slug optionGroups status").sort({ name: 1 }).lean();
    return response(true, 200, "Products found.", products);
  } catch (error) {
    return catchError(error);
  }
}
