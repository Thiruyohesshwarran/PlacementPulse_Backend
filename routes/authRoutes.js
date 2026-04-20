const express = require('express');
const router = express.Router();
const { authUser, googleAuthUser, registerUser, getUserProfile, updateUserProfile, changeUserPassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const passport = require('passport');

router.post('/register', registerUser);
router.post('/login', authUser);

// Google OAuth routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback', 
    passport.authenticate('google', { failureRedirect: `${process.env.CLIENT_URL || 'http://localhost:5173'}/login?error=google_failed` }),
    googleAuthUser // Successful authentication redirect
);


router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.put('/password', protect, changeUserPassword);

module.exports = router;
