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

const FOLDER_COMPRESS_PROFILES: Record<
  CloudinaryFolder,
  { maxDim: number; targetBytes: number; startQuality: number }
> = {
  "warba_traders/products": { maxDim: 1080, targetBytes: 140 * 1024, startQuality: 0.78 },
  "warba_traders/banners": { maxDim: 1280, targetBytes: 160 * 1024, startQuality: 0.78 },
  "warba_traders/id_cards": { maxDim: 640, targetBytes: 80 * 1024, startQuality: 0.75 },
  "warba_traders/invoices_private": { maxDim: 1280, targetBytes: 180 * 1024, startQuality: 0.78 },
};

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Compresses an image File client-side into high-efficiency WebP (or JPEG fallback)
 * using high-quality bicubic resizing and adaptive quality stepping so file size is
 * minimized without visibly degrading image sharpness.
 */
async function compressImageFileForUpload(
  file: File,
  folder: CloudinaryFolder
): Promise<File> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return file;
  }
  // Skip SVG / GIF animations so we never break vector or animated assets
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return file;
  }

  const profile = FOLDER_COMPRESS_PROFILES[folder] ?? {
    maxDim: 1080,
    targetBytes: 150 * 1024,
    startQuality: 0.78,
  };

  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, profile.maxDim / Math.max(srcW, srcH));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, dstW, dstH);

    // Prefer WebP (30-40% smaller than JPEG at identical perceptual quality)
    const testWebp = await canvasToBlob(canvas, "image/webp", profile.startQuality);
    const useWebp = Boolean(testWebp && testWebp.type === "image/webp");
    const mimeType = useWebp ? "image/webp" : "image/jpeg";
    const ext = useWebp ? ".webp" : ".jpg";

    let bestBlob: Blob | null = useWebp
      ? testWebp
      : await canvasToBlob(canvas, mimeType, profile.startQuality);

    // Step quality gently down only if still above target byte budget
    const qualitySteps = [0.68, 0.58, 0.50];
    for (const q of qualitySteps) {
      if (!bestBlob || bestBlob.size <= profile.targetBytes) break;
      const candidate = await canvasToBlob(canvas, mimeType, q);
      if (candidate && candidate.size < bestBlob.size) {
        bestBlob = candidate;
      }
    }

    if (!bestBlob || bestBlob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "upload";
    return new File([bestBlob], `${baseName}${ext}`, {
      type: mimeType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

/**
 * Compresses the image client-side, performs a real signed upload to Cloudinary
 * via /api/cloudinary/sign, and returns an eco-optimized delivery URL.
 */
export async function uploadImageToCloudinary(
  file: File,
  folder: CloudinaryFolder,
  transformation = "f_auto,q_auto:eco"
): Promise<CloudinaryUploadResult> {
  const compressedFile = await compressImageFileForUpload(file, folder);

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
  form.append("file", compressedFile);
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

  // Upgrade plain q_auto to q_auto:eco for maximum perceptual compression
  const ecoTransform = transformation.replace(/\bq_auto(?![:\w])/g, "q_auto:eco");
  const optimizedUrl = uploaded.secure_url.replace(
    "/upload/",
    `/upload/${ecoTransform}/`
  );

  return {
    secureUrl: uploaded.secure_url,
    optimizedUrl,
    publicId: uploaded.public_id,
    width: uploaded.width,
    height: uploaded.height,
  };
}
