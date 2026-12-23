import crypto from "node:crypto";
import { NextResponse } from "next/server";

const ALLOWED_FOLDERS = new Set([
  "warba_traders/products",
  "warba_traders/banners",
  "warba_traders/id_cards",
  "warba_traders/invoices_private",
]);

/**
 * POST /api/cloudinary/sign
 * Generates a short-lived Cloudinary signed upload payload server-side.
 * CLOUDINARY_API_SECRET never leaves the server.
 */
export async function POST(req: Request) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Cloudinary credentials are not configured on the server." },
      { status: 500 }
    );
  }

  let body: { folder?: string; publicId?: string } = {};
  try {
    body = (await req.json()) as { folder?: string; publicId?: string };
  } catch {
    body = {};
  }

  const folder =
    body.folder && ALLOWED_FOLDERS.has(body.folder)
      ? body.folder
      : "warba_traders/products";
  const timestamp = Math.floor(Date.now() / 1000);

  const params: Record<string, string | number> = {
    folder,
    timestamp,
  };
  if (body.publicId) {
    params.public_id = body.publicId.replace(/[^a-zA-Z0-9_-]/g, "");
  }

  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");

  const signature = crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");

  return NextResponse.json({
    cloudName,
    apiKey,
    folder,
    timestamp,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  });
}
