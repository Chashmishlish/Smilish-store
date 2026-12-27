import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import SizeChartModel from "@/models/SizeChart.model";
import { z } from "zod";

export async function POST(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }).safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid size chart ID.");

    await connectDB();
    const source = await SizeChartModel.findOne({ _id: parsed.data.id, deletedAt: null }).lean();
    if (!source) return response(false, 404, "Size chart not found.");

    const duplicate = await SizeChartModel.create({
      name: `${source.name} Copy`,
      type: source.type,
      media: source.media,
      columns: source.columns,
      rows: source.rows,
      status: "active",
    });
    return response(true, 201, "Size chart duplicated.", { _id: duplicate._id });
  } catch (error) {
    return catchError(error);
  }
}
