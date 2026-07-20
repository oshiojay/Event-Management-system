const router = require('express').Router()
const {registration, cancelRegistration} = require('../controller/registration')
const {authenticate, userAuth} = require('../middleware/auth')

router.post('/registration/:eventId', authenticate, userAuth, registration)
router.patch('/cancel/:registrationId', authenticate, userAuth, cancelRegistration)

module.exports = router
