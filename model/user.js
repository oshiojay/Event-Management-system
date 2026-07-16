const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
    fullName: {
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
    isVerified: {
        type: Boolean,
        default: false
    },
    failedLoginAttempts: {
      type: Number,
      default: 0
    },
    isLocked: {
      type: Boolean,
      default: false
    },
    otp: {
        type: String,
        trim: true
    },
    otpExpire:{
        type: Date,
         default: ()=>{
        return Date.now() + (1000*60*5)
}
    }
}, {timestamps: true})

const userModel = mongoose.model('Client', userSchema)

module.exports = userModel;
