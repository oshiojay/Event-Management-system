const mongoose = require('mongoose')

const eventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    startTime: {
        type: String,
        required: true,
        trim: true
    },
    capacity: {
        type: Number,
        required: true
    }
    
}, {timestamps: true})

const eventModel = mongoose.model('Event', eventSchema)

module.exports = eventModel;
