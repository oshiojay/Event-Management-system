const registrationModel = require('../model/registration')
const userModel = require('../model/user')
const eventModel = require('../model/event')


exports.registration = async (req, res) => {
    try{
        const userId = req.user.id
        const {eventId} = req.params
        //const {status} = req.body

        const user = await userModel.findById(userId)
        const event = await eventModel.findById(eventId)

        if(!user || !event || !event.capacity) {
            return res.status(400).json({
                message: 'Event/User not found or event is full'
            })
        }
        
        const newRegistration = new registrationModel({
            userId,
            eventId: event._id
        })

        await newRegistration.save()
        res.status(200).json({
            message: "Registration successful",
            data: newRegistration
        })

    } catch (error) {
        console.log(error.message),
        res.status(500).json({
            message: 'Something went wrong'
        })
    }
}


exports.cancelRegistration = async (req, res) => {
    try{
        const { registrationId } = req.params;
        const userId = req.user.id;

        const registration = await registrationModel.findOne({
            _id: registrationId,
            userId
        });
        if (!registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }

        // Update the status to 'canceled'
        registration.status = 'canceled';
        await registration.save();

        res.status(200).json({ message: 'Registration canceled successfully', registration });
    


    } catch (error) {
        console.log(error.message),
        res.status(500).json({
            message: 'Something went wrong'
        })
    }
}
