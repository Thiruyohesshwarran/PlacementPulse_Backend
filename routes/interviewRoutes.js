const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    getInterviews,
    createInterview,
    updateInterview,
    deleteInterview,
    getInterviewStats,
} = require('../controllers/interviewController');

router.get('/stats', protect, getInterviewStats);
router.route('/').get(protect, getInterviews).post(protect, createInterview);
router.route('/:id').put(protect, updateInterview).delete(protect, deleteInterview);

module.exports = router;
