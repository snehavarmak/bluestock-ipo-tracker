
const mongoose = require("mongoose");

const ipoSchema = new mongoose.Schema(
    {
        co: {
            type: String,
            required: true,
            trim: true
        },
        sym: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },
        price: {
            type: String,
            required: true,
            trim: true
        },
        size: {
            type: Number,
            required: true,
            min: 0
        },
        od: {
            type: Date,
            required: true
        },
        cd: {
            type: Date,
            required: true
        },
        gmp: {
            type: Number,
            default: 0
        },
        sub: {
            type: Number,
            default: 0,
            min: 0
        },
        st: {
            type: String,
            required: true,
            enum: ["Upcoming", "Open", "Closed", "Listed"]
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("IPO", ipoSchema);
