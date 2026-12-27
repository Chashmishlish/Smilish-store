import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import MediaModel from "@/models/Media.model";
import SizeChartModel from "@/models/SizeChart.model";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isVideoMediaUrl } from "@/lib/media";

const chartSchema = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.enum(["image", "measurements"]),
  media: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  columns: z.array(z.object({
    key: z.string().trim().min(1).regex(/^[a-z0-9_-]+$/i),
    label: z.string().trim().min(1).max(80),
  })).default([]),
  rows: z.array(z.object({
    values: z.array(z.string().trim().max(80)),
  })).default([]),
});

export async function GET(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");

    await connectDB();
    const params = request.nextUrl.searchParams;
    const start = Math.max(0, Number.parseInt(params.get("start") || "0", 10) || 0);
    const size = Math.min(100, Math.max(1, Number.parseInt(params.get("size") || "20", 10) || 20));
    const deleteType = params.get("deleteType");
    const filter = deleteType === "PD" ? { deletedAt: { $ne: null } } : { deletedAt: null };
    const globalFilter = params.get("globalFilter")?.trim();
    if (globalFilter) filter.name = { $regex: globalFilter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: "i" };
    const [charts, totalRowCount] = await Promise.all([
      SizeChartModel.find(filter).populate("media", "_id secure_url alt title").sort({ updatedAt: -1 }).skip(start).limit(size).lean(),
      SizeChartModel.countDocuments(filter),
    ]);

    return NextResponse.json({ success: true, data: charts, meta: { totalRowCount } });
  } catch (error) {
    return catchError(error);
  }
}

export async function POST(request) {
  try {
    const auth = await isAuthenticated("admin");
    if (!auth.isAuth) return response(false, 403, "Unauthorized.");

    const payload = await request.json();
    const parsed = chartSchema.safeParse(payload);
    if (!parsed.success) return response(false, 400, "Invalid size chart.", parsed.error);
    const chart = parsed.data;

    if (chart.type === "image" && !chart.media) {
      return response(false, 400, "Choose an image for this size chart.");
    }
    if (chart.type === "measurements") {
      if (chart.media || chart.columns.length < 2 || !chart.rows.length) {
        return response(false, 400, "Measurement charts need at least two columns and one row.");
      }
      if (chart.columns.some((column) => column.key.toLowerCase() !== column.key) ||
          new Set(chart.columns.map((column) => column.key.toLowerCase())).size !== chart.columns.length ||
          chart.rows.some((row) => row.values.length !== chart.columns.length)) {
        return response(false, 400, "Chart columns and row values must be unique and aligned.");
      }
    }

    await connectDB();
    if (chart.media) {
      const media = await MediaModel.findOne({ _id: chart.media, deletedAt: null }).select("secure_url").lean();
      if (!media) return response(false, 400, "The selected chart image is unavailable.");
      if (isVideoMediaUrl(media.secure_url)) return response(false, 400, "Size charts must use an image.");
    }

    const created = await SizeChartModel.create({
      ...chart,
      media: chart.type === "image" ? chart.media : undefined,
      columns: chart.type === "measurements" ? chart.columns : [],
      rows: chart.type === "measurements" ? chart.rows : [],
      status: "active",
    });
    return response(true, 201, "Size chart saved.", { _id: created._id });
  } catch (error) {
    return catchError(error);
  }
}
