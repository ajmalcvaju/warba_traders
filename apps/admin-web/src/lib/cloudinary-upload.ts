export type CloudinaryFolder =
  | "warba_traders/products"
  | "warba_traders/banners"
  | "warba_traders/id_cards"
  | "warba_traders/invoices_private";

export interface CloudinaryUploadResult {
  secureUrl: string;
  optimizedUrl: string;
  publicId: string;
  width: number;
  height: number;
}

/**
 * Performs a real signed upload to Cloudinary via /api/cloudinary/sign
 * and returns both the raw secure URL and an optimized delivery URL.
 */
export async function uploadImageToCloudinary(
  file: File,
  folder: CloudinaryFolder,
  transformation = "f_auto,q_auto"
): Promise<CloudinaryUploadResult> {
  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });

  if (!signRes.ok) {
    const err = await signRes.json().catch(() => ({}));
    throw new Error(err.error || "Failed to obtain Cloudinary upload signature.");
  }

  const signed = (await signRes.json()) as {
    cloudName: string;
    apiKey: string;
    folder: string;
    timestamp: number;
    signature: string;
    uploadUrl: string;
  };

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);

  const uploadRes = await fetch(signed.uploadUrl, {
    method: "POST",
    body: form,
  });

  if (!uploadRes.ok) {
    const errData = await uploadRes.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Cloudinary upload failed (${uploadRes.status}).`
    );
  }

  const uploaded = (await uploadRes.json()) as {
    secure_url: string;
    public_id: string;
    width: number;
    height: number;
  };

  const optimizedUrl = uploaded.secure_url.replace(
    "/upload/",
    `/upload/${transformation}/`
  );

  return {
    secureUrl: uploaded.secure_url,
    optimizedUrl,
    publicId: uploaded.public_id,
    width: uploaded.width,
    height: uploaded.height,
  };
}
