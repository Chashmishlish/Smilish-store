import cloudinary from "@/lib/cloudinary";
import { catchError, response } from "@/lib/helperFunction";
import { isAuthenticated } from "@/lib/authentication";
import { NextResponse } from "next/server";

export async function POST(request) {
    try {
        const auth = await isAuthenticated("admin")
        if (!auth.isAuth) return response(false, 403, "Unauthorized.")

        const payload = await request.json()
        const paramsToSign = payload?.paramsToSign
        if (!paramsToSign || typeof paramsToSign !== "object" || Array.isArray(paramsToSign)) {
            return response(false, 400, "Invalid upload-signature parameters.")
        }
        if (paramsToSign.upload_preset &&
            paramsToSign.upload_preset !== process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET) {
            return response(false, 400, "Invalid upload preset.")
        }
        if (!process.env.CLOUDINARY_SECRET_KEY) {
            return response(false, 500, "Cloudinary signing is not configured.")
        }

        const signature = cloudinary.utils.api_sign_request(paramsToSign, process.env.CLOUDINARY_SECRET_KEY)

        return NextResponse.json({signature})
        
    } catch (error) {
        return catchError(error)
    }
}