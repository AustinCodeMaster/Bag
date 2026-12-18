const express = require("express");
require("dotenv").config();
const cors = require("cors");

app.use(express.json()); //lets express read JSON data and API requests
app.use(cors());

const app = express();
const port = process.env.PORT || 5000;

app.get("/", (req, res) => {
    res.send("Bag Shop API is running");
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok"});
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});