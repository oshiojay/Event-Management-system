const mongoose = require('mongoose')

const registrationSchema = new mongoose.Schema({
    userId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'User',
        required: true
    },
    eventId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'Event',
        required: true
    },
    status:{
        type: String,
        enum: ['canceled', 'active'],
        default: 'active'
    }
    
}, {timestamps: true})

const registrationModel = mongoose.model('Registration', registrationSchema)

module.exports = registrationModel;
