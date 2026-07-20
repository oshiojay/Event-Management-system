const mongoose = require('mongoose')

const organizerSchema = new mongoose.Schema({
    name: { 
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    otp: {
        type: String
    },
    otpExpire: {
        type: Date
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    role: {
        type: String,
        default: "organizer"
    }
}, {timestamps: true})

const organizerModel = mongoose.model('Organizer', organizerSchema)

module.exports = organizerModel;
