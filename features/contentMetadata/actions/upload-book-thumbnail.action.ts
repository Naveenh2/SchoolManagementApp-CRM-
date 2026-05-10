"use server";

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { logger } from "@/lib/logger";

// Allowed image types for book thumbnails
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"] as const;
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const THUMBNAIL_WIDTH = 321;
const THUMBNAIL_HEIGHT = 333;

export type UploadBookThumbnailResult = 
  | { success: true; url: string } 
  | { success: false; error: string };

/**
 * Safely delete a thumbnail file from the filesystem if it exists
 */
export async function deleteThumbnailFile(relativeUrl: string | null): Promise<void> {
  if (!relativeUrl || !relativeUrl.startsWith('/book_thumbnails/')) {
    return;
  }

  try {
    const fileName = path.basename(relativeUrl);
    const filePath = path.join(process.cwd(), "public", "book_thumbnails", fileName);
    
    // Check if file exists before trying to delete
    try {
      await fs.access(filePath);
      await fs.unlink(filePath);
      logger.info(`Deleted old thumbnail: ${filePath}`);
    } catch (e: any) {
      if (e.code !== 'ENOENT') {
        logger.error(`Error deleting thumbnail file ${filePath}: ${e.message}`);
      }
    }
  } catch (err) {
    logger.error(`Failed to handle thumbnail deletion for ${relativeUrl}: ${err}`);
  }
}

/**
 * Upload and process a book thumbnail image
 * Converts all images to webp format and resizes to 321x333 dimensions
 * Saves to /public/book_thumbnails/ folder with unique naming
 */
export async function uploadBookThumbnail(
  formData: FormData,
  bookId: string,
  previousUrl?: string | null
): Promise<UploadBookThumbnailResult> {
  const file = formData.get("file");
  
  // Validate file input
  if (!file || !(file instanceof File)) {
    return { success: false, error: "No file uploaded" };
  }

  // Validate file type
  if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
    return { success: false, error: "Invalid file type. Only JPG, PNG, and WebP are allowed." };
  }

  // Validate file size
  if (file.size > MAX_SIZE_BYTES) {
    return { success: false, error: "File too large (max 5MB)" };
  }

  try {
    // Delete previous thumbnail if it exists
    if (previousUrl) {
      await deleteThumbnailFile(previousUrl);
    }

    // Read file buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Process image with Sharp: convert to webp and resize to exact dimensions
    const sharpInstance = sharp(buffer);
    let processedImage: Buffer;
    
    try {
      processedImage = await sharpInstance
        .resize(THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT, {
          fit: 'fill', // Ensures exact dimensions
          position: 'center' 
        })
        .webp({ quality: 85 })
        .toBuffer();
    } finally {
      // Always cleanup Sharp instance, even if toBuffer() throws
      sharpInstance.destroy();
    }

    // Create filename using book ID & timestamp to ensure uniqueness to tackle cache issues when same book is updated multiple times, this will help Image tag to fetch from fresh URL instead of cached version
    const fileName = `${bookId}-${Date.now()}.webp`;
    
    const uploadDir = path.join(process.cwd(), "public", "book_thumbnails");
    const uploadPath = path.join(uploadDir, fileName);

    // Ensure directory exists
    await fs.mkdir(uploadDir, { recursive: true });
    
    // Write processed image
    await fs.writeFile(uploadPath, processedImage);

    const relativeUrl = `/book_thumbnails/${fileName}`;
    logger.info(`Book thumbnail uploaded successfully: ${relativeUrl}`);
    
    return { success: true, url: relativeUrl };
  } catch (err) {
    logger.error({ err, bookId }, "uploadBookThumbnail error:");
    return { success: false, error: "Failed to process and upload thumbnail" };
  }
}
