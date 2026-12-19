const express = require("express"); //allows us to handle http requests
const router = express.Router();//groups authentication endpoints in one file
const prisma = require("../config/db");
const bcrypt = require("bcrypt");

router.post("/register", async (req, res) => {
    try {
        const { firstName, lastName, email, phone, password } = req.body ?? {};

        if (!firstName || !lastName || !email || !phone || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (typeof email !== "string" || !emailRegex.test(email)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters long"
            });
        }

        const phoneRegex = /^(?:0|\+254)(?:7|1)\d{8}$/;

        if (typeof phone !== "string" || !phoneRegex.test(phone)) {
            return res.status(400).json({
                message: "Invalid Kenyan phone number"
            });
        }
        const normalizedPhone = phone.startsWith("0")
            ? "+254" + phone.slice(1)
            : phone;

        const normalizedEmail = email.toLowerCase();
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: normalizedEmail },
                    { phone: normalizedPhone }
                ]
            }
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email or phone number already registered"
            });
        }
        const passwordHash = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data: {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,
                phone: normalizedPhone,
                passwordHash: passwordHash
            }
        });

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Registration failed" });
    }
});

module.exports = router;