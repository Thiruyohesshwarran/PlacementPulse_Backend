const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth2').Strategy;
const User = require('./models/User');

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

const defaultCallbackUrl = 'https://placementpulse-backend.onrender.com/api/auth/google/callback';
const resolvedCallbackUrl = process.env.CALLBACK_URL || defaultCallbackUrl;

console.log('GoogleStrategy initialized with callback URL:', resolvedCallbackUrl);

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: resolvedCallbackUrl,
            passReqToCallback: true,
        },
        async (req, accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails[0].value.toLowerCase();
                const googleId = profile.id;

                let user = await User.findOne({ email });

                if (user) {
                    // Update user if they don't have googleId yet or to sync profile
                    user.googleId = user.googleId || googleId;
                    user.name = user.name || profile.displayName;
                    user.avatarUrl = user.avatarUrl || profile.photos[0]?.value;
                    await user.save();
                } else {
                    user = await User.create({
                        name: profile.displayName,
                        email: email,
                        googleId: googleId,
                        avatarUrl: profile.photos[0]?.value,
                    });
                }
                return done(null, user);
            } catch (err) {
                return done(err, null);
            }
        }
    )
);
