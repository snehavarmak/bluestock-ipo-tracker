const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const ipoRoutes = require("./routes/ipo");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/ipos", ipoRoutes);
app.use('/api/trades', require('./routes/trades'));
app.use('/api/news', require('./routes/news'));
app.use('/api/fiidii', require('./routes/fiidii'));
app.use('/api/market', require('./routes/market'));
app.use('/api/profile', require('./routes/profile'));

// Basic backend test
app.get("/", (req, res) => {
    res.json({
        message: "Bluestock IPO Backend is running!"
    });
});

// Database connection status
app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"
    });
});

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from backend/.env");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Backend startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
