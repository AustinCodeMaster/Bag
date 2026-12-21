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

//PATCH, which allows an administrator to update specific product details without resubmitting the entire product.

router.patch("/:id", authenticateToken, authorizeRoles("ADMIN"), async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }
        const existingProduct = await prisma.product.findUnique({
            where: {
                id: id
            }
        });

        if (!existingProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const {
            name,
            description,
            price,
            widthCm,
            heightCm,
            depthCm,
            laptopFitInches,
            categoryId,
            isVisible
        } = req.body ?? {};

        const updateData = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    message: "Invalid product name"
                });
            }

            updateData.name = name.trim();
        }

        if (description !== undefined) {
            if (typeof description !== "string" || !description.trim()) {
                return res.status(400).json({
                    message: "Invalid product description"
                });
            }

            updateData.description = description.trim();
        }

        if (price !== undefined) {
            if (!Number.isFinite(price) || price <= 0 || price > 99999999.99) {
                return res.status(400).json({
                    message: "Invalid product price"
                });
            }

            updateData.price = price;
        }
        const dimensions = { widthCm, heightCm, depthCm };

        for (const [key, value] of Object.entries(dimensions)) {
            if (value !== undefined) {
                if (!Number.isFinite(value) || value <= 0 || value > 9999.99) {
                    return res.status(400).json({
                        message: `Invalid ${key}`
                    });
                }

                updateData[key] = value;
            }
        }
        if (laptopFitInches !== undefined) {
            if (
                laptopFitInches !== null &&
                (!Number.isFinite(laptopFitInches) ||
                    laptopFitInches <= 0 ||
                    laptopFitInches > 99.99)
            ) {
                return res.status(400).json({
                    message: "Invalid laptop size"
                });
            }

            updateData.laptopFitInches = laptopFitInches;
        }
        if (categoryId !== undefined) {
            if (!Number.isInteger(categoryId) || categoryId <= 0 || categoryId > 2147483647) {
                return res.status(400).json({
                    message: "Invalid category ID"
                });
            }

            const category = await prisma.category.findUnique({
                where: { id: categoryId }
            });

            if (!category || category.parentId === null) {
                return res.status(400).json({
                    message: "Please select a valid subcategory"
                });
            }

            updateData.categoryId = categoryId;
        }
        if (isVisible !== undefined) {
            if (typeof isVisible !== "boolean") {
                return res.status(400).json({
                    message: "Visibility must be true or false"
                });
            }

            updateData.isVisible = isVisible;
        }
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }
        const updatedProduct = await prisma.product.update({
            where: {
                id: id
            },
            data: updateData,
            include: {
                category: true,
                variants: true
            }
        });
        return res.status(200).json({
            message: "Product updated successfully",
            product: updatedProduct
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to update product"
        });
    }
});


router.delete("/:id", authenticateToken, authorizeRoles("ADMIN"), async (req, res) => {
    try {
        // Extract the product ID
        const id = Number(req.params.id);

        // Validate the product ID
        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        // Find the visible product and perform soft deletion
        const result = await prisma.product.updateMany({
            where: {
                id: id,
                isVisible: true
            },
            data: {
                isVisible: false
            }
        });

        // Check whether the product existed and was visible
        if (result.count === 0) {
            return res.status(404).json({
                message: "Product not found or already deleted"
            });
        }

        // Return successful response
        return res.status(200).json({
            message: "Product deleted successfully"
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Failed to delete product"
        });
    }
});

module.exports = router;