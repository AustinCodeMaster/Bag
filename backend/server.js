const express = require("express");
require("dotenv").config();
const cors = require("cors");
const prisma = require("./config/db");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json()); //lets express read JSON data and API requests
app.use(cors());
app.use("/api/categories", categoryRoutes);
app.use ("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/uploads", uploadRoutes);

app.get("/", (req, res) => {
    res.send("Bag Shop API is running");
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok"});
});

app.get("/api/db-test", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ message: "Database Connected Successfully"});
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Database connection failed"});
    }
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});