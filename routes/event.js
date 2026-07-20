const router = require('express').Router()
const {createEvent, getAllEvents, getOneEvent} = require('../controller/event')
const {createEventValidator} = require('../middleware/validator')
const {authenticate, userAuth, organizerAuth} = require('../middleware/auth')

router.post('/event', createEventValidator, authenticate, organizerAuth, createEvent)
router.get('/getAll', authenticate, userAuth, getAllEvents)
router.get('/event/:eventId', authenticate, userAuth, getOneEvent)

module.exports = router