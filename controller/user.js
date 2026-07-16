const userModel = require('../model/user')
const otpGenerator = require('otp-generator')
const bcrypt = require('bcrypt')
const brevo = require('../utils/brevo')
const {emailTemplate, sendOTPEmail} = require('../email')
const jwt = require('jsonwebtoken')


exports.createUser = async (req, res) => {
    try{
        const {fullName, email, password} = req.body
        const otp = otpGenerator.generate(6, { upperCaseAlphabets: false, specialChars: false, lowerCaseAlphabets: false }) 
        const otpExpire = new Date(Date.now() + 1000 * 60 * 5);

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const userDetail = new userModel({
            fullName,
            email:email.toLowerCase(),
            password:hashedPassword
        });

        await brevo(newClient.email, newClient.fullName, emailTemplate(newClient.fullName, newClient.otp))

        await userDetail.save()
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

        await brevo(existingUser.email, existingUser.fullName, sendOTPEmail(existingUser.fullName, existingUser.otp))
        res.status(200).json({
            message: 'OTP sent successfully. Please check your email.'
        });

    } catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}

exports.login =async (req, res) => {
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
        );

        res.status(200).json({
            message: 'Login successfull',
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

