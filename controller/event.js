const eventModel = require('../model/event')
const dayjs = require('dayjs');
const customParseFormat = require('dayjs/plugin/customParseFormat');

dayjs.extend(customParseFormat);


exports.createEvent = async (req, res) => {
    try{
        const { title, description, location, date, startTime, capacity } = req.body

        const visit = dayjs(date, "MM/DD/YYYY", true);

        if (!visit.isValid()) {
            return res.status(400).json({
                message: 'Invalid event date format. Use MM/DD/YYYY'
            });
        }


        const newEvent = new eventModel({
            title,
            description,
            location,
            date: visit.startOf('day').toDate(),
            startTime,
            capacity
        })

        await newEvent.save()

        res.status(201).json({
            message: "Event created successfully",
            data: newEvent
        })

    } catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}


exports.getAllEvents = async (req, res) => {
    try{
        const events = await eventModel.find()
        res.status(200).json({
            message: "Events retrieved successfully",
            data: events,
            count: events.length
        })
    } catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}

exports.getOneEvent = async (req, res) => {
    try{
        const {eventId} = req.params
        const event = await eventModel.findById(eventId)
        if(!event){
            return res.status(404).json({
                message: "Event not found"
            })
        }

        res.status(200).json({
            message: "Event retrieved successfully",
            data: event
        })

    } catch (error) {
        console.log(error.message)
        res.status(500).json({
            message: "Something went wrong"
        })
    }
}

