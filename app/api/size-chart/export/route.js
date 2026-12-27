import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import SizeChartModel from "@/models/SizeChart.model";

export async function GET() {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    await connectDB();
    const charts = await SizeChartModel.find({ deletedAt: null })
      .populate("media", "secure_url")
      .sort({ updatedAt: -1 })
      .lean();
    return response(true, 200, "Size charts exported.", charts);
  } catch (error) {
    return catchError(error);
  }
}
