const mongoose = require('mongoose');

const mockInterviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    interviewerName: {
        type: String,
        required: true
    },
    interviewerType: {
        type: String,
        enum: ['Self', 'Peer', 'Mentor'],
        default: 'Peer'
    },
    interviewerContact: {
        type: String,
        default: ''
    },
    date: {
        type: Date,
        required: true
    },
    type: {
        type: String,
        required: true
    },
    mode: {
        type: String,
        enum: ['Online', 'Offline'],
        default: 'Online'
    },
    meetingLink: {
        type: String,
        default: ''
    },
    notes: {
        type: String,
        default: ''
    },
    topics: {
        type: [String],
        default: []
    },
    rating: {
        type: Number,
        min: 1,
        max: 5
    },
    feedback: {
        type: String,
        default: ''
    },
    strengths: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['Scheduled', 'Completed', 'Missed'],
        default: 'Scheduled'
    },

    // Legacy fields kept optional to avoid breaking old documents.
    company: {
        type: String,
        default: ''
    },
    role: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('MockInterview', mockInterviewSchema);
