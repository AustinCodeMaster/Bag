const express = require("express");
const router = express.Router();
const sharp = require("sharp");
const cloudinary = require("../config/cloudinary");
const upload = require("../middleware/uploadMiddleware");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.post(
    "/",
    authenticateToken,
    authorizeRoles("ADMIN"),
    upload.single("image"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "Please upload an image"
                });
            }

            const metadata = await sharp(req.file.buffer).metadata();

            const allowedFormats = ["jpeg", "png", "webp"];

            if (!allowedFormats.includes(metadata.format)) {
                return res.status(400).json({
                    message: "Only JPEG, PNG and WebP images are allowed"
                });
            }

            const optimizedImage = await sharp(req.file.buffer)
                .rotate()
                .resize({
                    width: 1200,
                    height: 1200,
                    fit: "inside",
                    withoutEnlargement: true 
                })
                .webp({ quality: 80})
                .toBuffer();

            const result = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    {
                        folder: "bag-shop/products",
                        resource_type: "image" 
                    },
                    (error, result) => {
                        if (error) {
                            return reject(error);
                        }

                        resolve(result);
                    }
                );

                stream.end(optimizedImage);
            });

            return res.status(201).json({
                message: "Image Uploaded successfully",
                imageUrl: result.secure_url,
                publicId: result.public_id 
            });

        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: "Image upload failed"
            });
        }
    }
);

module.exports = router;