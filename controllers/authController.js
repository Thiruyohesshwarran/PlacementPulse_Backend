const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const normalizeOrigin = (url) => (typeof url === 'string' ? url.trim().replace(/\/$/, '') : '');
// Local fallback (disabled for deployment-first flow):
// const defaultClientUrl = 'http://localhost:5173';
const defaultClientUrl = 'https://placement-pulse-bo3k.vercel.app';
const clientUrl = normalizeOrigin(process.env.CLIENT_URL) || defaultClientUrl;


const buildAuthResponse = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    college: user.college,
    targetRole: user.targetRole,
    googleId: user.googleId || null,
    avatarUrl: user.avatarUrl || '',
    hasPassword: Boolean(user.password),
    authProvider: user.googleId ? 'google' : 'local',
    token: generateToken(user._id),
});

const buildProfileResponse = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    college: user.college,
    targetRole: user.targetRole,
    googleId: user.googleId || null,
    avatarUrl: user.avatarUrl || '',
    hasPassword: Boolean(user.password),
    authProvider: user.googleId ? 'google' : 'local',
});

// @desc    Auth user & get token
// @route   POST /api/auth/login
const authUser = async (req, res) => {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.password) {
        return res.status(401).json({ message: 'This account uses Google sign-in. Continue with Google.' });
    }

    if (await user.matchPassword(password)) {
        res.json(buildAuthResponse(user));
    } else {
        res.status(401).json({ message: 'Invalid email or password' });
    }
};

// @desc    Auth user with Google (Passport Callback)
// @route   GET /api/auth/google/callback
const googleAuthUser = async (req, res) => {
    try {
        const user = req.user; // Passport puts the user here after successful auth

        if (!user) {
            console.warn('Google auth callback missing user, redirecting to:', `${clientUrl}/login?error=auth_failed`);
            return res.redirect(`${clientUrl}/login?error=auth_failed`);
        }

        const token = generateToken(user._id);

        // Set cookie similar to reference project
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        });

        // Redirect to frontend success page
        console.info('Google auth success redirecting to:', `${clientUrl}/auth-success`);
        res.redirect(`${clientUrl}/auth-success`);
    } catch (error) {
        console.error('GOOGLE REDIRECT ERROR:', error.message);
        console.warn('Google auth error redirecting to:', `${clientUrl}/login?error=server_error`);
        res.redirect(`${clientUrl}/login?error=server_error`);
    }
};

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
    const { name, email, password, college, targetRole } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!name || !normalizedEmail || !password) {
        return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const userExists = await User.findOne({ email: normalizedEmail });

    if (userExists) {
        res.status(400).json({ message: 'User already exists' });
        return;
    }

    const user = await User.create({
        name,
        email: normalizedEmail,
        password,
        college,
        targetRole
    });

    if (user) {
        res.status(201).json(buildAuthResponse(user));
    } else {
        res.status(400).json({ message: 'Invalid user data' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
const getUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        res.json(buildProfileResponse(user));
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
const updateUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    const { name, college, targetRole } = req.body || {};

    if (!name) {
        return res.status(400).json({ message: 'Name is required' });
    }

    user.name = name;
    user.college = college ?? user.college;
    user.targetRole = targetRole ?? user.targetRole;

    const updatedUser = await user.save();

    res.json(buildAuthResponse(updatedUser));
};

// @desc    Change user password
// @route   PUT /api/auth/password
const changeUserPassword = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    const { currentPassword, newPassword } = req.body || {};

    if (!newPassword) {
        return res.status(400).json({ message: 'New password is required' });
    }

    if (user.password) {
        if (!currentPassword) {
            return res.status(400).json({ message: 'Current password is required' });
        }

        const matches = await user.matchPassword(currentPassword);
        if (!matches) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
};

module.exports = { authUser, googleAuthUser, registerUser, getUserProfile, updateUserProfile, changeUserPassword };
