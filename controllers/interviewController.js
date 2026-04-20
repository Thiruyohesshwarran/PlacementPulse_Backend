const MockInterview = require('../models/MockInterview');

const normalizeTopics = (topics) => {
    if (!topics) return [];
    if (Array.isArray(topics)) {
        return topics
            .map((topic) => String(topic || '').trim())
            .filter(Boolean);
    }

    return String(topics)
        .split(',')
        .map((topic) => topic.trim())
        .filter(Boolean);
};

const normalizeInterview = (interview) => {
    const plain = interview.toObject ? interview.toObject() : interview;
    const fallbackName = plain.interviewerName || plain.company || 'Interviewer';
    const statusMap = {
        Upcoming: 'Scheduled',
        Cancelled: 'Missed',
    };
    const normalizedStatus = statusMap[plain.status] || plain.status || 'Scheduled';

    return {
        ...plain,
        interviewerName: fallbackName,
        interviewerType: plain.interviewerType || 'Peer',
        interviewerContact: plain.interviewerContact || '',
        mode: plain.mode || 'Online',
        meetingLink: plain.meetingLink || '',
        notes: plain.notes || '',
        topics: Array.isArray(plain.topics) ? plain.topics : [],
        feedback: plain.feedback || '',
        strengths: plain.strengths || '',
        status: normalizedStatus,
    };
};

// @desc    Get all interviews for logged-in user
// @route   GET /api/interviews
const getInterviews = async (req, res) => {
    const interviews = await MockInterview.find({ user: req.user._id }).sort({ date: -1 });
    res.json(interviews.map(normalizeInterview));
};

// @desc    Create interview
// @route   POST /api/interviews
const createInterview = async (req, res) => {
    const {
        interviewerName,
        interviewerType,
        interviewerContact,
        date,
        type,
        mode,
        meetingLink,
        notes,
        status,
        rating,
        topics,
        feedback,
        strengths,
    } = req.body;

    if (!interviewerName || !date || !type) {
        return res.status(400).json({ message: 'interviewerName, date and type are required' });
    }

    const parsedRating = rating ? Number(rating) : undefined;
    const normalizedTopics = normalizeTopics(topics);
    const normalizedMode = mode || 'Online';

    const interview = await MockInterview.create({
        user: req.user._id,
        interviewerName,
        interviewerType: interviewerType || 'Peer',
        interviewerContact: interviewerContact || '',
        date,
        type,
        mode: normalizedMode,
        meetingLink: normalizedMode === 'Online' ? (meetingLink || '') : '',
        notes: notes || '',
        status: status || 'Scheduled',
        rating: parsedRating,
        topics: normalizedTopics,
        feedback: feedback || '',
        strengths: strengths || '',

        // Legacy mirror values for old UI compatibility.
        company: interviewerName,
        role: '',
    });

    res.status(201).json(normalizeInterview(interview));
};

// @desc    Update interview (add feedback/rating after completion)
// @route   PUT /api/interviews/:id
const updateInterview = async (req, res) => {
    const interview = await MockInterview.findById(req.params.id);

    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized' });
    }

    const payload = { ...req.body };

    if (Object.prototype.hasOwnProperty.call(payload, 'topics')) {
        payload.topics = normalizeTopics(payload.topics);
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'rating') && payload.rating !== undefined && payload.rating !== null && payload.rating !== '') {
        payload.rating = Number(payload.rating);
    }

    if (payload.mode === 'Offline') {
        payload.meetingLink = '';
    }

    if (payload.interviewerName) {
        // Keep legacy field aligned for old data readers.
        payload.company = payload.interviewerName;
    }

    const updated = await MockInterview.findByIdAndUpdate(req.params.id, payload, {
        returnDocument: 'after',
        runValidators: true,
    });

    res.json(normalizeInterview(updated));
};

// @desc    Delete interview
// @route   DELETE /api/interviews/:id
const deleteInterview = async (req, res) => {
    const interview = await MockInterview.findById(req.params.id);

    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized' });
    }

    await interview.deleteOne();
    res.json({ message: 'Interview removed' });
};

// @desc    Get interview stats (for dashboard)
// @route   GET /api/interviews/stats
const getInterviewStats = async (req, res) => {
    const interviews = await MockInterview.find({ user: req.user._id });
    const normalized = interviews.map(normalizeInterview);
    const now = new Date();

    const completed = normalized.filter((i) => i.status === 'Completed');
    const scheduled = normalized.filter((i) => i.status === 'Scheduled');
    const missed = normalized.filter((i) => i.status === 'Missed');

    const avgRating =
        completed.length > 0
            ? (completed.reduce((sum, i) => sum + (i.rating || 0), 0) / completed.length).toFixed(1)
            : 0;

    const upcomingList = scheduled
        .filter((i) => new Date(i.date) >= now)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 3);

    // Topic-wise performance based on completed interviews with ratings.
    const topicScoreMap = new Map();

    completed.forEach((interview) => {
        if (!interview.rating || !Array.isArray(interview.topics)) return;
        interview.topics.forEach((topic) => {
            const key = String(topic || '').trim();
            if (!key) return;

            const current = topicScoreMap.get(key) || { totalRating: 0, count: 0 };
            current.totalRating += Number(interview.rating);
            current.count += 1;
            topicScoreMap.set(key, current);
        });
    });

    const topicInsights = Array.from(topicScoreMap.entries()).map(([topic, value]) => {
        const avg = value.count > 0 ? value.totalRating / value.count : 0;
        let level = 'Strong';
        if (avg < 3) level = 'Weak';
        else if (avg < 4) level = 'Average';

        return {
            topic,
            avgRating: Number(avg.toFixed(1)),
            level,
            occurrences: value.count,
        };
    }).sort((a, b) => a.avgRating - b.avgRating);

    const areasToImprove = topicInsights.filter((item) => item.level !== 'Strong').slice(0, 5);
    const strengthsHighlights = completed
        .map((interview) => interview.strengths)
        .filter(Boolean)
        .slice(0, 5);

    res.json({
        total: normalized.length,
        completed: completed.length,
        scheduled: scheduled.length,
        missed: missed.length,
        upcoming: upcomingList.length,
        upcomingList,
        avgRating: parseFloat(avgRating),
        topicInsights,
        areasToImprove,
        strengthsHighlights,
    });
};

module.exports = { getInterviews, createInterview, updateInterview, deleteInterview, getInterviewStats };
