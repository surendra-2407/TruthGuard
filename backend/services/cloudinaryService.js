const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");

// Configure Cloudinary from environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Upload a video buffer to Cloudinary
 * @param {Buffer} buffer - The video file buffer
 * @param {string} mimeType - The MIME type of the video
 * @param {string} title - The title/filename for the upload
 * @returns {Promise<{url: string, publicId: string}>}
 */
function uploadVideoBuffer(buffer, mimeType, title = "video") {
  return new Promise((resolve, reject) => {
    const sanitizedTitle = title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "video",
        folder: "truthguard/videos",
        public_id: `${sanitizedTitle}_${Date.now()}`,
        overwrite: false,
        // Auto-generate thumbnail + optimize
        eager: [{ format: "jpg", transformation: [{ width: 400 }] }],
      },
      (error, result) => {
        if (error) return reject(new Error(`Cloudinary upload failed: ${error.message}`));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          thumbnailUrl: result.eager?.[0]?.secure_url || null,
          duration: result.duration || null,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    // Pipe the buffer into the upload stream
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

/**
 * Delete a file from Cloudinary (cleanup after analysis)
 * @param {string} publicId
 */
async function deleteCloudinaryFile(publicId, resourceType = "video") {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    console.log(`Cloudinary: Deleted ${publicId}`);
  } catch (err) {
    console.warn(`Cloudinary: Failed to delete ${publicId}:`, err.message);
  }
}

function isCloudinaryEnabled() {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

module.exports = {
  uploadVideoBuffer,
  deleteCloudinaryFile,
  isCloudinaryEnabled,
};
