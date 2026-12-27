import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import MediaModel from "@/models/Media.model";
import SizeChartModel from "@/models/SizeChart.model";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { isVideoMediaUrl } from "@/lib/media";

const schema = z.object({
  _id: z.string().regex(/^[a-f\d]{24}$/i),
  name: z.string().trim().min(2).max(120),
  type: z.enum(["image", "measurements"]),
  media: z.union([z.string().regex(/^[a-f\d]{24}$/i), z.null()]).optional(),
  columns: z.array(z.object({
    key: z.string().trim().min(1).regex(/^[a-z0-9_-]+$/i),
    label: z.string().trim().min(1).max(80),
  })).default([]),
  rows: z.array(z.object({
    values: z.array(z.string().trim().max(80)),
  })).default([]),
});

export async function PUT(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return response(false, 400, "Invalid size chart.", parsed.error);
    const chart = parsed.data;

    if (chart.type === "image" && !chart.media) {
      return response(false, 400, "Choose an image for this size chart.");
    }
    if (chart.type === "measurements" &&
        (chart.media || chart.columns.length < 2 || !chart.rows.length ||
         chart.columns.some((column) => column.key.toLowerCase() !== column.key) ||
         new Set(chart.columns.map((column) => column.key.toLowerCase())).size !== chart.columns.length ||
         chart.rows.some((row) => row.values.length !== chart.columns.length))) {
      return response(false, 400, "Measurement chart columns and row values must be unique and aligned.");
    }

    await connectDB();
    if (!isValidObjectId(chart._id)) return response(false, 400, "Invalid size chart ID.");
    if (chart.media) {
      const media = await MediaModel.findOne({ _id: chart.media, deletedAt: null }).select("secure_url").lean();
      if (!media) return response(false, 400, "The selected chart image is unavailable.");
      if (isVideoMediaUrl(media.secure_url)) return response(false, 400, "Size charts must use an image.");
    }

    const updated = await SizeChartModel.findOneAndUpdate(
      { _id: chart._id, deletedAt: null },
      {
        $set: {
          name: chart.name,
          type: chart.type,
          media: chart.type === "image" ? chart.media : null,
          columns: chart.type === "measurements" ? chart.columns : [],
          rows: chart.type === "measurements" ? chart.rows : [],
        },
      },
      { new: true, runValidators: true }
    );
    if (!updated) return response(false, 404, "Size chart not found.");
    return response(true, 200, "Size chart updated.");
  } catch (error) {
    return catchError(error);
  }
}
