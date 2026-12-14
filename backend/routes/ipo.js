
const express = require("express");
const mongoose = require("mongoose");
const IPO = require("../models/IPO");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// All IPO routes require login
router.use(authMiddleware);

// GET ALL IPOs
// GET /api/ipos
router.get("/", async (req, res) => {
    try {
        const ipos = await IPO.find({
            createdBy: req.userId
        }).sort({ createdAt: -1 });

        res.status(200).json(ipos);
    } catch (error) {
        console.error("Get IPO error:", error.message);
        res.status(500).json({
            message: "Unable to retrieve IPO records"
        });
    }
});

// ADD NEW IPO
// POST /api/ipos
router.post("/", async (req, res) => {
    try {
        const {
            co, sym, price, size,
            od, cd, gmp, sub, st
        } = req.body;

        if (
            !co || !sym || !price ||
            size === undefined || !od || !cd || !st
        ) {
            return res.status(400).json({
                message: "Please provide all required IPO details"
            });
        }

        if (new Date(cd) < new Date(od)) {
            return res.status(400).json({
                message: "Close date cannot be earlier than open date"
            });
        }

        const ipo = await IPO.create({
            co,
            sym,
            price,
            size,
            od,
            cd,
            gmp: gmp ?? 0,
            sub: sub ?? 0,
            st,
            createdBy: req.userId
        });

        res.status(201).json({
            message: "IPO added successfully",
            ipo
        });

    } catch (error) {
        console.error("Add IPO error:", error.message);
        res.status(500).json({
            message: "Unable to add IPO"
        });
    }
});

// UPDATE IPO
// PUT /api/ipos/:id
router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid IPO ID"
            });
        }

        const { od, cd } = req.body;

        if (od && cd && new Date(cd) < new Date(od)) {
            return res.status(400).json({
                message: "Close date cannot be earlier than open date"
            });
        }

        const ipo = await IPO.findOneAndUpdate(
            {
                _id: id,
                createdBy: req.userId
            },
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!ipo) {
            return res.status(404).json({
                message: "IPO not found"
            });
        }

        res.status(200).json({
            message: "IPO updated successfully",
            ipo
        });

    } catch (error) {
        console.error("Update IPO error:", error.message);
        res.status(500).json({
            message: "Unable to update IPO"
        });
    }
});

// DELETE IPO
// DELETE /api/ipos/:id
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid IPO ID"
            });
        }

        const ipo = await IPO.findOneAndDelete({
            _id: id,
            createdBy: req.userId
        });

        if (!ipo) {
            return res.status(404).json({
                message: "IPO not found"
            });
        }

        res.status(200).json({
            message: "IPO deleted successfully"
        });

    } catch (error) {
        console.error("Delete IPO error:", error.message);
        res.status(500).json({
            message: "Unable to delete IPO"
        });
    }
});

module.exports = router;
