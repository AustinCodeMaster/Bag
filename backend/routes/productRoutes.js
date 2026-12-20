const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.get("/", async (req, res) => {
    try {
        const products = await prisma.product.findMany({
            where: {
                isVisible: true
            },
            include: {
                category: true,
                variants: true
            }
        });

        res.json(products);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to retrieve products" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        const product = await prisma.product.findUnique({
            where: {
                id: id,
                isVisible: true
            },
            include: {
                category: true,
                variants: true
            }
        });

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to retrieve product" });
    }
});
//This creates the protected product creation endpoint and extracts the product details submitted by the administrator.
router.post("/", authenticateToken, authorizeRoles("ADMIN"), async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            widthCm,
            heightCm,
            depthCm,
            laptopFitInches,
            categoryId,
            variants
        } = req.body ?? {};

        if (
            typeof name !== "string" || !name.trim() ||
            typeof description !== "string" || !description.trim()
        ) {
            return res.status(400).json({
                message: "Product name and description are required"
            });
        }

        if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
            return res.status(400).json({
                message: "Price must be a positive number"
            });
        }
        if (
            !Number.isFinite(widthCm) || widthCm <= 0 ||
            !Number.isFinite(heightCm) || heightCm <= 0 ||
            !Number.isFinite(depthCm) || depthCm <= 0
        ) {
            return res.status(400).json({
                message: "Width, height and depth must be positive numbers"
            });
        }

        if (
            laptopFitInches != null &&
            (!Number.isFinite(laptopFitInches) || laptopFitInches <= 0)
        ) {
            return res.status(400).json({
                message: "Laptop size must be a positive number"
            });
        }

        if (!Number.isInteger(categoryId) || categoryId <= 0 || categoryId > 2147483647) {
            return res.status(400).json({
                message: "Invalid category ID"
            });
        }

        const category = await prisma.category.findUnique({
            where: {
                id: categoryId
            }
        });

        if (!category) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        if (category.parentId === null) {
            return res.status(400).json({
                message: "Please select a subcategory for the product"
            })
        }
        if (!Array.isArray(variants) || variants.length === 0) {
            return res.status(400).json({
                message: "At least one product variant is required"
            });
        }

        const colours = new Set();

        for (const variant of variants) {
            if (
                !variant ||
                typeof variant.colour !== "string" ||
                !variant.colour.trim()
            ) {
                return res.status(400).json({
                    message: "Each variant must have a valid colour"
                });
            }
            if (
                typeof variant.imageUrl !== "string" ||
                !URL.canParse(variant.imageUrl) ||
                new URL(variant.imageUrl).protocol !== "https:"
            ) {
                return res.status(400).json({
                    message: "Each variant must have a valid HTTPS image URL"
                });
            }
            if (
                !Number.isInteger(variant.stock) ||
                variant.stock < 0 ||
                variant.stock > 2147483647
            ) {
                return res.status(400).json({
                    message: "Stock must be a non-negative whole number"
                });
            }
            const normalizedColour = variant.colour.trim().toLowerCase();

            if (colours.has(normalizedColour)) {
                return res.status(400).json({
                    message: "Duplicate colours are not allowed"
                });
            }

            colours.add(normalizedColour);
        }

        const product = await prisma.product.create({
            data: {
                name: name.trim(),
                description: description.trim(),
                price,
                widthCm,
                heightCm,
                depthCm,
                laptopFitInches: laptopFitInches ?? null,
                categoryId,
                variants: {
                    create: variants.map(variant => ({
                        colour: variant.colour.trim(),
                        imageUrl: variant.imageUrl.trim(),
                        stock: variant.stock
                    }))
                }
            },
            include: {
                category: true,
                variants: true
            }
        });

        return res.status(201).json({
            message: "Product created successfully",
            product
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to create product"
        });
    }
});
module.exports = router;