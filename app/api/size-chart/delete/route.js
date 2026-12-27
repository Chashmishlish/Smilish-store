import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import ProductModel from "@/models/Product.model";
import SizeChartModel from "@/models/SizeChart.model";
import { z } from "zod";

const deleteSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
  deleteType: z.enum(["SD", "RSD"]),
});

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");
    const parsed = deleteSchema.safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid size chart operation.");

    await connectDB();
    const { ids, deleteType } = parsed.data;
    if (deleteType === "SD") {
      const referenced = await ProductModel.exists({ sizeChart: { $in: ids } });
      if (referenced) return response(false, 409, "This chart is assigned to a product. Archive it instead.");
      await SizeChartModel.updateMany({ _id: { $in: ids }, deletedAt: null }, { $set: { deletedAt: new Date() } });
    } else {
      await SizeChartModel.updateMany({ _id: { $in: ids } }, { $set: { deletedAt: null } });
    }
    return response(true, 200, deleteType === "SD" ? "Size charts moved to trash." : "Size charts restored.");
  } catch (error) {
    return catchError(error);
  }
}

export async function DELETE() {
  return response(false, 405, "Permanent size chart deletion is disabled.");
}
