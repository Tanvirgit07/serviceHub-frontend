/** Read an image file, scale it down and return a compressed JPEG data URL (fits in localStorage). */
export function fileToDataUrl(file: File, maxSide = 1600, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Hosts configured in next.config.mjs. Category photos pasted by an admin can come from anywhere → those skip the optimizer. */
const OPTIMIZED_HOSTS = ["res.cloudinary.com", "images.unsplash.com", "i.pravatar.cc"];
export const isOptimizable = (src: string) => {
  if (src.startsWith("/") || src.startsWith("data:")) return true;
  try { return OPTIMIZED_HOSTS.includes(new URL(src).hostname); } catch { return false; }
};
