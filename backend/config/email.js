const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({//transporter is the object Nodemailer will use to send emails through Gmail.
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

module.exports = transporter;