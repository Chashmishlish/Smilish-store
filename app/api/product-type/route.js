import { isAuthenticated } from "@/lib/authentication";
import { connectDB } from "@/lib/databaseConnection";
import { catchError, response } from "@/lib/helperFunction";
import ProductTypeModel from "@/models/ProductType.model";
import { productTypeCreateSchema } from "@/lib/productTypeSchemas";
import { NextResponse } from "next/server";

const escapedRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(request) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");

        await connectDB();
        const params = request.nextUrl.searchParams;
        const requestedStart = Number.parseInt(params.get("start") || "0", 10);
        const requestedSize = Number.parseInt(params.get("size") || "20", 10);
        const start = Number.isFinite(requestedStart) ? Math.max(0, requestedStart) : 0;
        const size = Number.isFinite(requestedSize) ? Math.min(100, Math.max(1, requestedSize)) : 20;
        const deleteType = params.get("deleteType");
        const filter = deleteType === "PD" ? { deletedAt: { $ne: null } } : { deletedAt: null };
        const globalFilter = params.get("globalFilter")?.trim();
        if (globalFilter) {
            const search = escapedRegex(globalFilter);
            filter.$or = [{ name: { $regex: search, $options: "i" } }, { slug: { $regex: search, $options: "i" } }];
        }

        const [types, totalRowCount] = await Promise.all([
            ProductTypeModel.find(filter)
                .select("_id name slug status isVisible createdAt updatedAt deletedAt")
                .sort({ name: 1 })
                .skip(start)
                .limit(size)
                .lean(),
            ProductTypeModel.countDocuments(filter),
        ]);
        return NextResponse.json({
            success: true,
            statusCode: 200,
            message: "Product types found.",
            data: types,
            meta: { totalRowCount },
        });
    } catch (error) {
        return catchError(error);
    }
}

export async function POST(request) {
    try {
        const auth = await isAuthenticated("admin");
        if (!auth.isAuth) return response(false, 403, "Unauthorized.");
        const parsed = productTypeCreateSchema.safeParse(await request.json());
        if (!parsed.success) return response(false, 400, "Provide a valid product type name and key.", parsed.error);

        await connectDB();
        if (await ProductTypeModel.exists({ slug: parsed.data.slug })) {
            return response(false, 409, "This product type key is already in use.");
        }
        const created = await ProductTypeModel.create({
            ...parsed.data,
            status: "draft",
            isVisible: true,
        });
        return response(true, 201, "Product type saved as draft.", { _id: created._id, slug: created.slug });
    } catch (error) {
        return catchError(error);
    }
}
