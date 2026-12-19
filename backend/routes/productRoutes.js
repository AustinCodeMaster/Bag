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

router.get("/:id", async (req, res) => {
   try {
       const id = Number(req.params.id);

       if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
           return res.statusCode(400).json({ message: "Invalid product ID" });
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
    res.status(500).json({ message: "Failed tp retrieve product" });
   }
});
module.exports = router;