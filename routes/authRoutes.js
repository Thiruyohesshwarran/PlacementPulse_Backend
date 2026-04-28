const express = require('express');
const router = express.Router();
const { authUser, googleAuthUser, registerUser, getUserProfile, updateUserProfile, changeUserPassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const passport = require('passport');
const normalizeOrigin = (url) => (typeof url === 'string' ? url.trim().replace(/\/$/, '') : '');
// Local fallback (disabled for deployment-first flow):
// const defaultClientUrl = 'http://localhost:5173';
const defaultClientUrl = 'https://placement-pulse-bo3k.vercel.app';
const clientUrl = normalizeOrigin(process.env.CLIENT_URL) || defaultClientUrl;

router.post('/register', registerUser);
router.post('/login', authUser);

// Google OAuth routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback', 
    passport.authenticate('google', { failureRedirect: `${clientUrl}/login?error=google_failed` }),
    googleAuthUser // Successful authentication redirect
);

router.get('/google/failure', (req, res) => {
    res.status(500).json({
        message: 'Google login failed.',
        clientUrl,
        nodeEnv: process.env.NODE_ENV || 'undefined',
    });
});


router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.put('/password', protect, changeUserPassword);

module.exports = router;
