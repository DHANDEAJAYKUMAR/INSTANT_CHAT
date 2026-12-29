import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../middleware/error.js";

export { cloudinary };

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Saves a photo in Cloudinary and returns its link. MongoDB keeps only this link.
export const savePhoto = async (photo) => {
  if (typeof photo !== "string" || !photo.startsWith("data:image/")) {
    throw new AppError(400, "Please choose an image file.");
  }

  try {
    const { secure_url } = await cloudinary.uploader.upload(photo, { folder: "instant-chat" });
    return secure_url;
  } catch (error) {
    console.error("Photo upload failed:", error.http_code || "", error.message);
    throw new AppError(502, "The photo could not be uploaded. Please try another photo.");
  }
};

// Deletes a photo from Cloudinary. Its link looks like this: https://.../v12345/instant-chat/abc.jpg
export const deletePhoto = async (link) => {
  const photoId = link.match(/instant-chat\/[^./]+/)?.[0];
  if (!photoId) return;

  try {
    await cloudinary.uploader.destroy(photoId, { invalidate: true });
  } catch (error) {
    console.error("Photo delete failed:", error.http_code || "", error.message);
  }
};
