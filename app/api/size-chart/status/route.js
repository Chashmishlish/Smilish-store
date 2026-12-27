import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import SizeChartModel from "@/models/SizeChart.model";
import { z } from "zod";

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = z.object({
      id: z.string().regex(/^[a-f\d]{24}$/i),
      status: z.enum(["active", "archived"]),
    }).safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid size chart status.");

    await connectDB();
    const updated = await SizeChartModel.findOneAndUpdate(
      { _id: parsed.data.id, deletedAt: null },
      { $set: { status: parsed.data.status } },
      { new: true }
    );
    if (!updated) return response(false, 404, "Size chart not found.");
    return response(true, 200, parsed.data.status === "archived" ? "Size chart archived." : "Size chart restored.");
  } catch (error) {
    return catchError(error);
  }
}
