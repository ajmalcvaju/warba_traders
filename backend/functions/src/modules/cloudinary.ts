import * as crypto from "node:crypto";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { z } from "zod";

const cloudinaryApiSecret = defineSecret("CLOUDINARY_API_SECRET");

const SignRequestSchema = z.object({
  folder: z.enum([
    "warba/products",
    "warba/categories",
    "warba/brands",
    "warba/banners",
    "warba/employees",
    "warba/id-assets",
  ]),
  publicId: z.string().min(3).max(120).optional(),
});

/**
 * Generates short-lived Cloudinary signed upload parameters on the server.
 * The Cloudinary API secret is NEVER exposed to Flutter or Next.js browser clients.
 */
export const createCloudinaryUploadSignature = onCall(
  { secrets: [cloudinaryApiSecret] },
  async (request) => {
    const caller = request.auth;
    if (!caller || caller.token.admin !== true) {
      throw new HttpsError("permission-denied", "Administrator access required for media uploads.");
    }

    const parsed = SignRequestSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", "Invalid upload folder.");
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const params: Record<string, string | number> = {
      folder: parsed.data.folder,
      timestamp,
    };
    if (parsed.data.publicId) {
      params.public_id = parsed.data.publicId;
    }

    const sortedParamString = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join("&");

    const secret = cloudinaryApiSecret.value();
    const signature = crypto
      .createHash("sha1")
      .update(`${sortedParamString}${secret}`)
      .digest("hex");

    return {
      timestamp,
      folder: parsed.data.folder,
      signature,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
      apiKey: process.env.CLOUDINARY_API_KEY ?? "",
    };
  }
);
