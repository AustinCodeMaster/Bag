const express = require("express");
const router = express.Router();
const prisma = require("../config/db");

router.get("/", async (req,res) => {
    try {
        const categories = await prisma.category.findMany({
            where: {
                parentId: null 
            },
            include: {
                children: true 
            }
        });
        res.json(categories);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to retrieve categories" });
    }
});

module.exports = router;