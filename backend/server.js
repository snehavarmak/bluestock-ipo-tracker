
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const ipoRoutes = require("./routes/ipo");

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB connection (reused between serverless requests)
let dbConnectionPromise;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing");
    }

    if (!dbConnectionPromise) {
        dbConnectionPromise = mongoose
            .connect(process.env.MONGO_URI)
            .catch((error) => {
                dbConnectionPromise = null;
                throw error;
            });
    }

    await dbConnectionPromise;
}

// Connect to MongoDB before handling API requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);

        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/ipos", ipoRoutes);
app.use("/api/trades", require("./routes/trades"));
app.use("/api/news", require("./routes/news"));
app.use("/api/fiidii", require("./routes/fiidii"));
app.use("/api/market", require("./routes/market"));
app.use("/api/profile", require("./routes/profile"));

// ---- Serve the website pages (only these files, never the backend folder or .env) ----
const path = require("path");
const SITE = path.join(__dirname, "..");

app.use("/js", express.static(path.join(SITE, "js")));
app.use("/css", express.static(path.join(SITE, "css")));

const PAGES = ["index", "dashboard", "ipo", "profile", "trade-journal", "fii-dii",
    "market-radar", "news", "tools", "help", "check"];

app.get("/", (req, res) => res.sendFile(path.join(SITE, "index.html")));
PAGES.forEach(p => app.get("/" + p + ".html", (req, res) => res.sendFile(path.join(SITE, p + ".html"))));

// Database health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"
    });
});

// Local development only
if (require.main === module) {
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

// Export Express app for Vercel
module.exports = app;
