import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import SizeChartModel from "@/models/SizeChart.model";
import { isValidObjectId } from "mongoose";

export async function GET(request, { params }) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");

    const { id } = await params;
    if (!isValidObjectId(id)) return response(false, 400, "Invalid size chart ID.");

    await connectDB();
    const chart = await SizeChartModel.findOne({ _id: id, deletedAt: null })
      .populate("media", "_id secure_url alt title")
      .lean();
    if (!chart) return response(false, 404, "Size chart not found.");
    return response(true, 200, "Size chart found.", chart);
  } catch (error) {
    return catchError(error);
  }
}
