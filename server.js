const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const session = require('express-session');
const passport = require('passport');
const cookieParser = require('cookie-parser');
require('./passport-setup');

const app = express();

const normalizeOrigin = (url) => (typeof url === 'string' ? url.trim().replace(/\/$/, '') : '');
// Local fallback (disabled for deployment-first flow):
// const defaultClientUrl = 'http://localhost:5173';
const defaultClientUrl = 'https://placement-pulse-bo3k.vercel.app';
const clientUrl = normalizeOrigin(process.env.CLIENT_URL) || defaultClientUrl;

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Middleware
app.use(cors({
    origin: clientUrl,
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Sessions
app.use(
    session({
        secret: process.env.JWT_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: process.env.NODE_ENV === 'production',
            httpOnly: true,
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 24 * 60 * 60 * 1000, // 1 day
        },
    })
);


app.use(passport.initialize());
app.use(passport.session());


// Database connection
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

connectDB();

// Basic route
app.get('/', (req, res) => {
    res.send('PlacementPulse API is running...');
});

// Import Routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

const dsaRoutes = require('./routes/dsaRoutes');
app.use('/api/dsa', dsaRoutes);

const interviewRoutes = require('./routes/interviewRoutes');
app.use('/api/interviews', interviewRoutes);

const communityRoutes = require('./routes/communityRoutes');
app.use('/api/community', communityRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
