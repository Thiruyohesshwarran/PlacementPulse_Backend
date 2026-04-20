const DSALog = require('../models/DSALog');

// @desc    Get all DSA logs for logged-in user
// @route   GET /api/dsa
const getDSALogs = async (req, res) => {
    const { topic, difficulty, status, search } = req.query;
    const filter = { user: req.user._id };

    if (topic) filter.topic = topic;
    if (difficulty) filter.difficulty = difficulty;
    if (status) filter.status = status;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const logs = await DSALog.find(filter).sort({ createdAt: -1 });
    res.json(logs);
};

// @desc    Create DSA log
// @route   POST /api/dsa
const createDSALog = async (req, res) => {
    const { title, platform, topic, difficulty, status, notes } = req.body;

    if (!title || !platform || !topic || !difficulty) {
        return res.status(400).json({ message: 'title, platform, topic and difficulty are required' });
    }

    const log = await DSALog.create({
        user: req.user._id,
        title,
        platform,
        topic,
        difficulty,
        status: status || 'Pending',
        notes,
    });

    res.status(201).json(log);
};

// @desc    Update DSA log
// @route   PUT /api/dsa/:id
const updateDSALog = async (req, res) => {
    const log = await DSALog.findById(req.params.id);

    if (!log) return res.status(404).json({ message: 'Log not found' });
    if (log.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized' });
    }

    const updated = await DSALog.findByIdAndUpdate(req.params.id, req.body, {
        returnDocument: 'after',
        runValidators: true,
    });

    res.json(updated);
};

// @desc    Delete DSA log
// @route   DELETE /api/dsa/:id
const deleteDSALog = async (req, res) => {
    const log = await DSALog.findById(req.params.id);

    if (!log) return res.status(404).json({ message: 'Log not found' });
    if (log.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized' });
    }

    await log.deleteOne();
    res.json({ message: 'Log removed' });
};

// @desc    Get DSA stats (for dashboard)
// @route   GET /api/dsa/stats
const getDSAStats = async (req, res) => {
    const logs = await DSALog.find({ user: req.user._id });

    const totalSolved = logs.filter((l) => l.status === 'Solved').length;

    // Weekly activity: last 7 days
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const weekly = [];

    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dateStr = d.toDateString();
        const count = logs.filter((l) => new Date(l.createdAt).toDateString() === dateStr).length;
        weekly.push({ name: dayLabels[d.getDay()], solved: count });
    }

    // Streak: consecutive days going back from today
    const dateSet = new Set(logs.map((l) => new Date(l.createdAt).toDateString()));
    let streak = 0;
    for (let i = 0; i <= 365; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        if (dateSet.has(d.toDateString())) {
            streak++;
        } else {
            break;
        }
    }

    res.json({ totalSolved, weekly, streak });
};

module.exports = { getDSALogs, createDSALog, updateDSALog, deleteDSALog, getDSAStats };
