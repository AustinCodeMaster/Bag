const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.get("/", async (req, res) => {
    try {
        const {
            search,
            categoryId,
            colour,
            minPrice,
            maxPrice,
            laptopFitInches,
            minWidth,
            maxWidth,
            minHeight,
            maxHeight,
            minDepth,
            maxDepth,
            inStock
        } = req.query;
        const where = {
            isVisible: true
        };

        if (typeof search === "string" && search.trim()) {
            where.OR = [
                {
                    name: {
                        contains: search.trim()
                    }
                },
                {
                    description: {
                        contains: search.trim()
                    }
                }
            ];
        }
        if (categoryId !== undefined) {
            const id = Number(categoryId);

            if (
                typeof categoryId !== "string" ||
                !/^\d+$/.test(categoryId) ||
                !Number.isInteger(id) ||
                id <= 0 ||
                id > 2147483647
            ) {
                return res.status(400).json({
                    message: "Invalid category ID"
                });
            }

            where.AND = [
                {
                    OR: [
                        { categoryId: id },
                        { category: { parentId: id } }
                    ]
                }
            ];
        }
        if (colour !== undefined) {
            if (typeof colour !== "string" || !colour.trim()) {
                return res.status(400).json({
                    message: "Invalid colour"
                });
            }

            where.variants = {
                some: {
                    colour: colour.trim()
                }
            };
        }
        if (minPrice !== undefined || maxPrice !== undefined) {
            where.price = {};

            if (minPrice !== undefined) {
                const min = Number(minPrice);

                if (
                    typeof minPrice !== "string" ||
                    !minPrice.trim() ||
                    !Number.isFinite(min) ||
                    min < 0
                ) {
                    return res.status(400).json({
                        message: "Invalid minimum price"
                    });
                }

                where.price.gte = min;
            }

            if (maxPrice !== undefined) {
                const max = Number(maxPrice);

                if (
                    typeof maxPrice !== "string" ||
                    !maxPrice.trim() ||
                    !Number.isFinite(max) ||
                    max < 0
                ) {
                    return res.status(400).json({
                        message: "Invalid maximum price"
                    });
                }

                where.price.lte = max;
            }

            if (
                minPrice !== undefined &&
                maxPrice !== undefined &&
                where.price.gte > where.price.lte
            ) {
                return res.status(400).json({
                    message: "Minimum price cannot exceed maximum price"
                });
            }
        }
        if (laptopFitInches !== undefined) {
            const laptopSize = Number(laptopFitInches);

            if (
                typeof laptopFitInches !== "string" ||
                !laptopFitInches.trim() ||
                !Number.isFinite(laptopSize) ||
                laptopSize <= 0 ||
                laptopSize > 99.99
            ) {
                return res.status(400).json({
                    message: "Invalid laptop size"
                });
            }

            where.laptopFitInches = {
                gte: laptopSize
            };
        }
        if (minWidth !== undefined || maxWidth !== undefined) {
            where.widthCm = {};

            if (minWidth !== undefined) {
                const min = Number(minWidth);

                if (
                    typeof minWidth !== "string" ||
                    !minWidth.trim() ||
                    !Number.isFinite(min) ||
                    min <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid minimum width"
                    });
                }

                where.widthCm.gte = min;
            }

            if (maxWidth !== undefined) {
                const max = Number(maxWidth);

                if (
                    typeof maxWidth !== "string" ||
                    !maxWidth.trim() ||
                    !Number.isFinite(max) ||
                    max <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid maximum width"
                    });
                }

                where.widthCm.lte = max;
            }

            if (
                minWidth !== undefined &&
                maxWidth !== undefined &&
                where.widthCm.gte > where.widthCm.lte
            ) {
                return res.status(400).json({
                    message: "Minimum width cannot exceed maximum width"
                });
            }
        }
        if (minHeight !== undefined || maxHeight !== undefined) {
            where.heightCm = {};

            if (minHeight !== undefined) {
                const min = Number(minHeight);

                if (
                    typeof minHeight !== "string" ||
                    !minHeight.trim() ||
                    !Number.isFinite(min) ||
                    min <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid minimum height"
                    });
                }

                where.heightCm.gte = min;
            }

            if (maxHeight !== undefined) {
                const max = Number(maxHeight);

                if (
                    typeof maxHeight !== "string" ||
                    !maxHeight.trim() ||
                    !Number.isFinite(max) ||
                    max <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid maximum height"
                    });
                }

                where.heightCm.lte = max;
            }

            if (
                minHeight !== undefined &&
                maxHeight !== undefined &&
                where.heightCm.gte > where.heightCm.lte
            ) {
                return res.status(400).json({
                    message: "Minimum height cannot exceed maximum height"
                });
            }
        }
        if (minDepth !== undefined || maxDepth !== undefined) {
            where.depthCm = {};

            if (minDepth !== undefined) {
                const min = Number(minDepth);

                if (
                    typeof minDepth !== "string" ||
                    !minDepth.trim() ||
                    !Number.isFinite(min) ||
                    min <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid minimum depth"
                    });
                }

                where.depthCm.gte = min;
            }

            if (maxDepth !== undefined) {
                const max = Number(maxDepth);

                if (
                    typeof maxDepth !== "string" ||
                    !maxDepth.trim() ||
                    !Number.isFinite(max) ||
                    max <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid maximum depth"
                    });
                }

                where.depthCm.lte = max;
            }

            if (
                minDepth !== undefined &&
                maxDepth !== undefined &&
                where.depthCm.gte > where.depthCm.lte
            ) {
                return res.status(400).json({
                    message: "Minimum depth cannot exceed maximum depth"
                });
            }
        }
        if (inStock !== undefined) {
            if (inStock !== "true" && inStock !== "false") {
                return res.status(400).json({
                    message: "inStock must be true or false"
                });
            }

            if (inStock === "true") {
                where.variants = {
                    some: {
                        colour: colour?.trim(),
                        stock: {
                            gt: 0
                        }
                    }
                };
            } else if (colour !== undefined) {
                where.variants = {
                    some: {
                        colour: colour.trim(),
                        stock: 0
                    }
                };
            } else {
                where.variants = {
                    none: {
                        stock: {
                            gt: 0
                        }
                    }
                };
            }
        }
        const products = await prisma.product.findMany({
            where,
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

router.post("/:id/variants", authenticateToken, authorizeRoles("ADMIN"), async (req, res) => {
    try {
        const productId = Number(req.params.id);
        const { colour, imageUrl, stock } = req.body ?? {};

        if (!Number.isInteger(productId) || productId <= 0 || productId > 2147483647) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }
        const product = await prisma.product.findUnique({
            where: {
                id: productId,
                isVisible: true
            }
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }
        if (typeof colour !== "string" || !colour.trim()) {
            return res.status(400).json({
                message: "A valid colour is required"
            });
        }
        if (
            typeof imageUrl !== "string" ||
            !URL.canParse(imageUrl) ||
            new URL(imageUrl).protocol !== "https:"
        ) {
            return res.status(400).json({
                message: "A valid HTTPS image URL is required"
            });
        }
        if (
            !Number.isInteger(stock) ||
            stock < 0 ||
            stock > 2147483647
        ) {
            return res.status(400).json({
                message: "Stock must be a non-negative whole number"
            });
        }
        const existingVariant = await prisma.productVariant.findFirst({
            where: {
                productId: productId,
                colour: colour.trim()
            }
        });

        if (existingVariant) {
            return res.status(409).json({
                message: "This colour already exists for this product"
            });
        }
        const variant = await prisma.productVariant.create({
            data: {
                productId: productId,
                colour: colour.trim(),
                imageUrl: imageUrl.trim(),
                stock
            }
        });

        return res.status(201).json({
            message: "Product variant created successfully",
            variant
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to create product variant"
        });
    }
});

router.patch("/:id/variants/:variantId", authenticateToken, authorizeRoles("ADMIN"), async (req, res) => {
    try {
        const productId = Number(req.params.id);
        const variantId = Number(req.params.variantId);

        const { colour, imageUrl, stock } = req.body ?? {};

        if (
            !Number.isInteger(productId) ||
            productId <= 0 ||
            productId > 2147483647 ||
            !Number.isInteger(variantId) ||
            variantId <= 0 ||
            variantId > 2147483647
        ) {
            return res.status(400).json({
                message: "Invalid product or variant ID"
            });
        }
        const existingVariant = await prisma.productVariant.findFirst({
            where: {
                id: variantId,
                productId: productId,
                product: {
                    isVisible: true
                }
            }
        });

        if (!existingVariant) {
            return res.status(404).json({
                message: "Product variant not found"
            });
        }
        if (
            colour === undefined &&
            imageUrl === undefined &&
            stock === undefined
        ) {
            return res.status(400).json({
                message: "Provide at least one field to update"
            });
        }
        if (
            colour !== undefined &&
            (typeof colour !== "string" || !colour.trim())
        ) {
            return res.status(400).json({
                message: "A valid colour is required"
            });
        }
        if (
            imageUrl !== undefined &&
            (
                typeof imageUrl !== "string" ||
                !URL.canParse(imageUrl) ||
                new URL(imageUrl).protocol !== "https:"
            )
        ) {
            return res.status(400).json({
                message: "A valid HTTPS image URL is required"
            });
        }
        if (
            stock !== undefined &&
            (
                !Number.isInteger(stock) ||
                stock < 0 ||
                stock > 2147483647
            )
        ) {
            return res.status(400).json({
                message: "Stock must be a non-negative whole number"
            });
        }
        if (colour !== undefined) {
            const duplicateColour = await prisma.productVariant.findFirst({
                where: {
                    productId: productId,
                    colour: colour.trim(),
                    id: {
                        not: variantId
                    }
                }
            });

            if (duplicateColour) {
                return res.status(409).json({
                    message: "This colour already exists for this product"
                });
            }
        }
        const updateData = {};

        if (colour !== undefined) {
            updateData.colour = colour.trim();
        }

        if (imageUrl !== undefined) {
            updateData.imageUrl = imageUrl.trim();
        }

        if (stock !== undefined) {
            updateData.stock = stock;
        }
        const updatedVariant = await prisma.productVariant.update({
            where: {
                id: variantId,
                productId: productId
            },
            data: updateData
        });
        return res.status(200).json({
            message: "Product variant updated successfully",
            variant: updatedVariant
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to update product variant"
        });
    }
});

module.exports = router;