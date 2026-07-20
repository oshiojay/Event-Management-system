const router = require('express').Router();
const {createUser, verifyUserOtp, resendOtp, login, forgotPassword, resetPassword, changePassword} = require('../controller/user')
const {authenticate} = require('../middleware/auth')
const {createUserValidator, verifyOtpValidator, loginValidator, forgotPasswordValidator, resetPasswordValidator, changePasswordValidator} = require('../middleware/validator')

router.post('/user', createUserValidator, createUser),
router.post('/verify', verifyOtpValidator, verifyUserOtp),
router.post('/resend-otp', resendOtp),
router.post('/login', loginValidator, login),

router.post('/forgot-password', forgotPasswordValidator, forgotPassword),
router.post('/reset-password', resetPasswordValidator, resetPassword),
router.post('/change-password', changePasswordValidator, authenticate, changePassword)

module.exports = router