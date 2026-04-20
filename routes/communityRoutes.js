const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    getCommunityPosts,
    createCommunityPost,
    updateCommunityPost,
    deleteCommunityPost,
} = require('../controllers/communityController');

router.route('/posts').get(protect, getCommunityPosts).post(protect, createCommunityPost);
router.route('/posts/:postId').put(protect, updateCommunityPost).delete(protect, deleteCommunityPost);

module.exports = router;