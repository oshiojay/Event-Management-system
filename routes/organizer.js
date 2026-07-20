const router = require('express').Router()
const {createOrganizer, verifyOrganizerOtp, resendOtp, login, forgotPassword, resetPassword, changePassword} = require('../controller/organizer')
const {authenticate} = require('../middleware/auth')
const {createOrganizerValidator, verifyOtpValidator, loginValidator, forgotPasswordValidator, resetPasswordValidator, changePasswordValidator} = require('../middleware/validator')

router.post('/', createOrganizerValidator, createOrganizer),
router.post('/verify', verifyOtpValidator, verifyOrganizerOtp),
router.post('/resend-otp', resendOtp),
router.post('/login', loginValidator, login),

router.post('/forgot-password', forgotPasswordValidator, forgotPassword),
router.post('/reset-password', resetPasswordValidator, resetPassword),
router.post('/change-password', changePasswordValidator, authenticate, changePassword)

module.exports = router
