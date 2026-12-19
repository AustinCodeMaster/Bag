const express = require("express");
const router = express.Router();
const prisma = require("../config/db");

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
        res.statusCode(500).json({ message: "Failed to retrieve products"});
    }
});

module.exports = router;