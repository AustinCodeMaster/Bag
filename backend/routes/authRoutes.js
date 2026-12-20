const express = require("express"); //allows us to handle http requests
const router = express.Router();//groups authentication endpoints in one file
const prisma = require("../config/db");
const bcrypt = require("bcrypt");
const transporter = require("../config/email");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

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

        const verificationCode = crypto.randomInt(100000, 1000000).toString();

        const verificationCodeHash = await bcrypt.hash(verificationCode, 12);

        const verificationExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const user = await prisma.user.create({
            data: {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,
                phone: normalizedPhone,
                passwordHash: passwordHash,
                verificationCodeHash: verificationCodeHash,
                verificationExpiresAt: verificationExpiresAt,
                verificationSentAt: new Date()
            }
        });
        await transporter.sendMail({
            from: `"Bag Shop <${process.env.EMAIL_USER}>`,
            to: normalizedEmail,
            subject: "Verify your Bag Shop account",
            text: `Your verification code is ${verificationCode}. It expires in 10 minutes.`
        });

        return res.status(201).json({
            message: "Registration successful. Check your email for the verification code.",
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

router.post("/verify-email", async (req, res) => {
    try {
        const { email, code } = req.body ?? {};

        if (!email || !code) {
            return res.status(400).json({
                message: "Email and verification code are required"
            });
        }

        //This validates that the code contains exactly six digits and retrieves the registered user from MariaDB using their email address.
        if (typeof email !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
            return res.status(400).json({
                message: "Invalid email or verification code format"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: {
                email: normalizedEmail
            }
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid email or verification code"
            });
        }

        if (user.emailVerified) {
            return res.status(400).json({
                message: "Email is already verified"
            });
        }
        if (
            !user.verificationCodeHash ||
            !user.verificationExpiresAt ||
            user.verificationExpiresAt <= new Date()
        ) {
            return res.status(400).json({
                message: "Verification code has expired. Request a new code."
            });
        }

        if (user.verificationAttempts >= 5) {
            return res.status(429).json({
                message: "Too many verification attempts. Request a new code."
            });
        }
        const isCodeValid = await bcrypt.compare(
            code,
            user.verificationCodeHash
        );
        if (!isCodeValid) {
            await prisma.user.updateMany({
                where: {
                    id: user.id,
                    emailVerified: false,
                    verificationCodeHash: user.verificationCodeHash,
                    verificationAttempts: { lt: 5 }
                },
                data: {
                    verificationAttempts: {
                        increment: 1
                    }
                }
            });

            return res.status(400).json({
                message: "Invalid verification code"
            });
        }
        const result = await prisma.user.updateMany({
            where: {
                id: user.id,
                emailVerified: false,
                verificationCodeHash: user.verificationCodeHash,
                verificationExpiresAt: { gt: new Date() },
                verificationAttempts: { lt: 5 }
            },
            data: {
                emailVerified: true,
                verificationCodeHash: null,
                verificationExpiresAt: null,
                verificationAttempts: 0,
                verificationSentAt: null
            }
        });
        if (result.count === 0) {
            return res.status(400).json({
                message: "Verification code is no longer valid"
            });
        }

        return res.status(200).json({
            message: "Email verified successfully"
        });
    } catch (error) {
        console.error(error);
        res.status.apply(500).json({ message: "Email verification failed" });
    }
});

router.post("/resend-verification", async (req, res) => {
    try {
        const { email } = req.body ?? {};

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (typeof email !== "string" || !emailRegex.test(email.trim())) {
            return res.status(400).json({
                message: "A valid email address is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: {
                email: normalizedEmail
            }
        });

        if (!user || user.emailVerified) {
            return res.status(200).json({
                message: "If the account is eligible, a verification code will be sent."
            });
        }

        if (
            user.verificationSentAt &&
            Date.now() - user.verificationSentAt.getTime() < 60 * 1000
        ) {
            return res.status(429).json({
                message: "Please wait 60 seconds before requesting another code."
            });
        }

        const verificationCode = crypto.randomInt(100000, 1000000).toString();

        const verificationCodeHash = await bcrypt.hash(verificationCode, 12);

        const verificationExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        const result = await prisma.user.updateMany({
            where: {
                id: user.id,
                emailVerified: false,
                OR: [
                    { verificationSentAt: null },
                    { verificationSentAt: { lte: new Date(Date.now() - 60000) } }
                ]
            },
            data: {
                verificationCodeHash: verificationCodeHash,
                verificationExpiresAt: verificationExpiresAt,
                verificationAttempts: 0,
                verificationSentAt: new Date()
            }
        });

        if (result.count === 0) {
            return res.status(429).json({
                message: "Unable to resend code. Please try again later."
            });
        }

        await transporter.sendMail({
            from: `"Bag Shop" <${process.env.EMAIL_USER}>`,
            to: normalizedEmail,
            subject: "Your new Bag Shop verification code",
            text: `Your new verification code is ${verificationCode}. It expires in 10 minutes.`
        });

        return res.status(200).json({
            message: "If the account is eligible, a verification code will be sent."
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to resend verification code"
        });
    }
});

router.post("/login", async (req,res) => {
    try {
        const { email, password } = req.body ?? {};

        if (typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || !password) {
                return res.status(400).json({
                    message: "Email and password are required"
                });
            }
        
        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: {
                email: normalizedEmail
            }
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash 
        );
        
        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (!user.emailVerified) {
            return res.status(403).json({
                message: "Please verify your email before logging in"
            });
        }

        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role 
            },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: "1h"
            }
        );

        return res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Login failed"
        });
    }
});

router.get("/me", authenticateToken, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: req.user.userId 
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                role: true 
            }
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to retrieve profile"
        });
    }
});

router.get("/admin", authenticateToken, authorizeRoles("ADMIN"), (req, res) => {
    res.status(200).json({
        message: "Welcome to the admin dashboard"
    });
});

module.exports = router;