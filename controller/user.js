const userModel = require('../model/user')
const otpGenerator = require('otp-generator')
const bcrypt = require('bcrypt')
const {sendSingleEmail} = require('../utils/brevo')
const {emailTemplate, sendOTPEmail, resetPasswordTemplate, resetPasswordSuccessfulTemplate} = require('../email')
const jwt = require('jsonwebtoken')

const isEmailDeliveryError = (error) => error.code === "BREVO_EMAIL_FAILED"

exports.createUser = async (req, res) => {
    try{
        const {fullName, email, password} = req.body
        const otp = otpGenerator.generate(6, { upperCaseAlphabets: false, specialChars: false, lowerCaseAlphabets: false })
        const otpExpire = new Date(Date.now() + 1000 * 60 * 5);

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const userDetail = new userModel({
            fullName,
            email: email.toLowerCase(),
            password: hashedPassword,
            otp,
            otpExpire
        });


        await userDetail.save()

        
        await sendSingleEmail({
            email: email.toLowerCase(),
            name: fullName,
            html: emailTemplate(fullName, otp),
            subject: "Verify your email — OTP"
        })

        res.status(201).json({
            message: "User created successfully",
            data: userDetail
        })

    } catch (error) {
        if (isEmailDeliveryError(error)) {
            return res.status(503).json({
                message: "Unable to send verification email. Please try again."
            })
        }

        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.verifyUserOtp = async (req, res) => {
    try{
        const {email, otp} = req.body

        const user = await userModel.findOne({email: email.toLowerCase()})
        if(!user){
            return res.status(404).json({
                message: "User not found"
            })
        }

        if(Date.now() > user.otpExpire || user.otp !== otp){
            return res.status(400).json({
                message: "Invalid or expired OTP"
            })
        }

        user.isVerified = true
        await user.save()

        res.status(200).json({
            message: "User verified successfully",
            data: user
        })

    }catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.resendOtp = async (req, res) => {
    try{
        const {email} = req.body
        const existingUser = await userModel.findOne({email: email.toLowerCase()})
        if(!existingUser){
            return res.status(404).json({
                message: "User not found"
            })
        }

        const otp = otpGenerator.generate(6, { upperCaseAlphabets: false, specialChars: false, lowerCaseAlphabets: false })
        const otpExpire = new Date(Date.now() + 1000 * 60 * 5);

        existingUser.otp = otp
        existingUser.otpExpire = otpExpire
        await existingUser.save()

        await sendSingleEmail({
            email: email.toLowerCase(),
            name: existingUser.fullName,
            html: sendOTPEmail(existingUser.fullName, otp),
            subject: "Resend OTP"
        })

        res.status(200).json({
            message: 'OTP sent successfully. Please check your email.'
        })

    } catch (error) {
        if (isEmailDeliveryError(error)) {
            return res.status(503).json({
                message: "Unable to send OTP. Please try again."
            })
        }

        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}

exports.login = async (req, res) => {
    try{
        const {email, password} = req.body
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            })
        }

        const user = await userModel.findOne({email: email.toLowerCase()})
        if(!user){
            return res.status(404).json({
                message: "Invalid email or password"
            })
        }

        const correctPassword = await bcrypt.compare(password, user.password)

        if (!correctPassword) {
            user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1
            if (user.failedLoginAttempts >= 5){
                user.isLocked = true
                await user.save()
                return res.status(429).json({
                    message: 'Account locked'
                })
            }

            await user.save()

            return res.status(400).json({
                message: 'Invalid Credentials',
                attemptsRemaining: 5 - user.failedLoginAttempts
            })
        }

        const token = jwt.sign(
            {id: user.id, role: user.role},
            process.env.SECERT_KEY,
            {expiresIn: '1d'}
        )

        res.status(200).json({
            message: 'Login successful',
            token,
            user
        })
    } catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.forgotPassword = async (req,res) =>{
    try {
        const {email} = req.body
        const user = await userModel.findOne({email: email.toLowerCase()})

        if(!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        const OTP = otpGenerator.generate(6, { upperCaseAlphabets: false, lowerCaseAlphabets: false, specialChars: false })
        const expiresAt = new Date(Date.now() + 1000 * 60 * 5)

        const emailData = {
            name: user.fullName,
            otp: OTP
        }

        user.otp = OTP
        user.otpExpire = expiresAt
        await user.save()

        await sendSingleEmail({
            email: email.toLowerCase(),
            name: user.fullName,
            html: resetPasswordTemplate(emailData),
            subject: "Password Reset OTP"
        })

        res.status(200).json({
            message: 'Please check your email for password OTP'
        })

    } catch (error) {
        if (isEmailDeliveryError(error)) {
            return res.status(503).json({
                message: "Unable to send password OTP. Please try again."
            })
        }

        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.resetPassword = async (req,res) => {
    try {
        const { email, password } = req.body
        const user = await userModel.findOne({email: email.toLowerCase()})

        if(!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        if (!password) {
            return res.status(400).json({
                message: "Password is required"
            })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)
        user.password = hashedPassword
        await user.save()

        await sendSingleEmail({
            email: email.toLowerCase(),
            name: user.fullName,
            html: resetPasswordSuccessfulTemplate(user.fullName),
            subject: "Password Reset Successful"
        })

        res.status(200).json({
            message: "Password reset successfully"
        })

    } catch (error) {
        if (isEmailDeliveryError(error)) {
            return res.status(503).json({
                message: "Unable to send confirmation email. Password was reset though."
            })
        }

        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body
        const user = await userModel.findById(req.user.id)

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        const checkPassword = await bcrypt.compare(oldPassword, user.password)
        if (!checkPassword) {
            return res.status(400).json({
                message: "Old password is invalid"
            })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(newPassword, salt)

        user.password = hashedPassword
        await user.save()

        res.status(200).json({
            message: "Password changed successfully"
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}
