const organizerModel = require('../model/organizer')
const otpGenerator = require('otp-generator')
const bcrypt = require('bcrypt')
const {sendSingleEmail} = require('../utils/brevo')
const {emailTemplate, sendOTPEmail, resetPasswordTemplate, resetPasswordSuccessfulTemplate} = require('../email')
const jwt = require('jsonwebtoken')


exports.createOrganizer = async (req, res) => {
    try{
        const {name, email, password} = req.body
        const otp = otpGenerator.generate(6, { upperCaseAlphabets: false, specialChars: false, lowerCaseAlphabets: false })
        const otpExpire = new Date(Date.now() + 1000 * 60 * 5);

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const organizerDetail = new organizerModel({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            otp,
            otpExpire
        });


        await organizerDetail.save()

        
        await sendSingleEmail({
            email: email.toLowerCase(),
            name: name,
            html: emailTemplate(name, otp),
            subject: "Verify your email — OTP"
        })

        res.status(201).json({
            message: "organizer created successfully",
            data: organizerDetail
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


exports.verifyOrganizerOtp = async (req, res) => {
    try{
        const {email, otp} = req.body

        const organizer = await organizerModel.findOne({email: email.toLowerCase()})
        if(!organizer){
            return res.status(404).json({
                message: "organizer not found"
            })
        }

        if(Date.now() > organizer.otpExpire || organizer.otp !== otp){
            return res.status(400).json({
                message: "Invalid or expired OTP"
            })
        }

        organizer.isVerified = true
        await organizer.save()

        res.status(200).json({
            message: "organizer verified successfully",
            data: organizer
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
        const existingorganizer = await organizerModel.findOne({email: email.toLowerCase()})
        if(!existingorganizer){
            return res.status(404).json({
                message: "organizer not found"
            })
        }

        const otp = otpGenerator.generate(6, { upperCaseAlphabets: false, specialChars: false, lowerCaseAlphabets: false })
        const otpExpire = new Date(Date.now() + 1000 * 60 * 5);

        existingorganizer.otp = otp
        existingorganizer.otpExpire = otpExpire
        await existingorganizer.save()

        await sendSingleEmail({
            email: email.toLowerCase(),
            name: existingorganizer.fullName,
            html: sendOTPEmail(existingorganizer.fullName, otp),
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

        const organizer = await organizerModel.findOne({email: email.toLowerCase()})
        if(!organizer){
            return res.status(404).json({
                message: "Invalid email or password"
            })
        }

        const correctPassword = await bcrypt.compare(password, organizer.password)

        if (!correctPassword) {
            organizer.failedLoginAttempts = (organizer.failedLoginAttempts || 0) + 1
            if (organizer.failedLoginAttempts >= 5){
                organizer.isLocked = true
                await organizer.save()
                return res.status(429).json({
                    message: 'Account locked'
                })
            }

            await organizer.save()

            return res.status(400).json({
                message: 'Invalid Credentials',
                attemptsRemaining: 5 - organizer.failedLoginAttempts
            })
        }

        const token = jwt.sign(
            {id: organizer.id, role: organizer.role},
            process.env.SECERT_KEY,
            {expiresIn: '1d'}
        )

        res.status(200).json({
            message: 'Login successful',
            token,
            organizer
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
        const organizer = await organizerModel.findOne({email: email.toLowerCase()})

        if(!organizer) {
            return res.status(404).json({
                message: "organizer not found"
            })
        }

        const OTP = otpGenerator.generate(6, { upperCaseAlphabets: false, lowerCaseAlphabets: false, specialChars: false })
        const expiresAt = new Date(Date.now() + 1000 * 60 * 5)

        const emailData = {
            name: organizer.fullName,
            otp: OTP
        }

        organizer.otp = OTP
        organizer.otpExpire = expiresAt
        await organizer.save()

        await sendSingleEmail({
            email: email.toLowerCase(),
            name: organizer.name,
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
        const organizer = await organizerModel.findOne({email: email.toLowerCase()})

        if(!organizer) {
            return res.status(404).json({
                message: "organizer not found"
            })
        }

        if (!password) {
            return res.status(400).json({
                message: "Password is required"
            })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)
        organizer.password = hashedPassword
        await organizer.save()

        await sendSingleEmail({
            email: email.toLowerCase(),
            name: organizer.fullName,
            html: resetPasswordSuccessfulTemplate(organizer.fullName),
            subject: "Password Reset Successful"
        })

        res.status(200).json({
            message: "Password reset successfully"
        })

    } catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body
        const organizer = await organizerModel.findById(req.organizer.id)

        if (!organizer) {
            return res.status(404).json({
                message: "organizer not found"
            })
        }

        const checkPassword = await bcrypt.compare(oldPassword, organizer.password)
        if (!checkPassword) {
            return res.status(400).json({
                message: "Old password is invalid"
            })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(newPassword, salt)

        organizer.password = hashedPassword
        await organizer.save()

        res.status(200).json({
            message: "Password changed successfully"
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}
