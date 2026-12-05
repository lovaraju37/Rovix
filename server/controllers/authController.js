const User = require('../models/User');
const jwt = require('jsonwebtoken');
const pendingReg = require('../services/pendingRegistrationService');
const emailService = require('../services/emailService');
const { OAuth2Client } = require('google-auth-library');

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const generateUsername = async () => {
  for (let i = 0; i < 10; i++) {
    const candidate = `user_${Math.floor(Math.random() * 1000000)}`;
    if (!(await User.findOne({ username: candidate }))) return candidate;
  }
  return `user_${Date.now().toString(36)}`;
};

const getGoogleClient = () => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error('Google OAuth is not configured');
  }
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALLBACK_URL
  );
};

// @desc    Register — store pending (no DB write until OTP verified)
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    // Reject if a verified account already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    // Generate a unique username
    let username;
    let usernameExists = true;
    while (usernameExists) {
      username = `user_${Math.floor(Math.random() * 1000000)}`;
      usernameExists = !!(await User.findOne({ username }));
    }

    // Store in memory — nothing written to MongoDB yet
    const otp = await pendingReg.create({ email: normalizedEmail, username, password });

    // Send the OTP by email
    try {
      await emailService.sendOtpEmail(normalizedEmail, otp);
    } catch (mailError) {
      console.error('Failed to send OTP email:', mailError.message);
      // The pending registration still exists — user can use resend
      return res.status(500).json({
        message: 'Registration saved, but we could not send the email. Please use "Resend Code".'
      });
    }

    // Also log to console in development as a fallback
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[DEV] OTP for ${normalizedEmail}: ${otp}\n`);
    }

    res.status(201).json({
      message: 'Registration started. Check your email for the 6-digit verification code.',
      email: normalizedEmail
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
};

// @desc    Verify OTP — creates the User in MongoDB only on success
// @route   POST /api/auth/verify-otp
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const result = await pendingReg.verify(email, otp.toString());

    if (result === 'expired') {
      return res.status(400).json({ message: 'The OTP has expired. Please register again.' });
    }
    if (result === 'locked') {
      return res.status(400).json({ message: 'Too many failed attempts. Please register again.' });
    }
    if (!result) {
      return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
    }

    // OTP verified — now persist the user to MongoDB.
    // The password in result.passwordHash is already bcrypt-hashed by the
    // pending registration service. Set _passwordAlreadyHashed to tell
    // the pre-save hook to skip hashing it a second time.
    const user = new User({
      username: result.username,
      email: result.email,
      password: result.passwordHash
    });
    user._passwordAlreadyHashed = true;
    await user.save();

    res.status(201).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      onboardingComplete: user.onboardingComplete,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('VerifyOTP error:', error);
    res.status(500).json({ message: 'Verification failed. Please try again.' });
  }
};

// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
exports.resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const otp = await pendingReg.regenerateOtp(email);

    if (!otp) {
      return res.status(400).json({
        message: 'No pending registration found or it has expired. Please register again.'
      });
    }

    try {
      await emailService.sendOtpEmail(email, otp);
    } catch (mailError) {
      console.error('Failed to resend OTP email:', mailError.message);
      return res.status(500).json({ message: 'Could not resend the email. Please try again.' });
    }

    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[DEV] Resent OTP for ${email}: ${otp}\n`);
    }

    res.json({ message: 'A new code has been sent to your email.' });
  } catch (error) {
    console.error('ResendOTP error:', error);
    res.status(500).json({ message: 'Failed to resend OTP. Please try again.' });
  }
};

// @desc    Check if a username is available
// @route   GET /api/auth/username-available?username=xxx
exports.checkUsername = async (req, res) => {
  try {
    const { username } = req.query;

    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }

    const trimmed = String(username).trim();

    if (trimmed.length < 3 || trimmed.length > 30) {
      return res.json({ available: false, reason: 'Username must be between 3 and 30 characters' });
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      return res.json({ available: false, reason: 'Only letters, numbers and underscores are allowed' });
    }

    const taken = await User.findOne({ username: trimmed });
    res.json({ available: !taken, reason: taken ? 'That username is already taken' : null });
  } catch (error) {
    console.error('CheckUsername error:', error);
    res.status(500).json({ message: 'Could not check the username' });
  }
};

// Word banks for generating friendly random usernames
const ADJECTIVES = [
  'swift', 'bright', 'calm', 'clever', 'cosmic', 'dapper', 'eager', 'epic',
  'fierce', 'gentle', 'golden', 'happy', 'hidden', 'jolly', 'keen', 'lucky',
  'mellow', 'noble', 'quiet', 'rapid', 'royal', 'silent', 'smooth', 'solar',
  'steady', 'stellar', 'supreme', 'tidy', 'urban', 'vivid', 'witty', 'zesty'
];
const NOUNS = [
  'falcon', 'otter', 'panda', 'tiger', 'wolf', 'eagle', 'shark', 'koala',
  'comet', 'nebula', 'quasar', 'orbit', 'pixel', 'vector', 'cipher', 'matrix',
  'raven', 'shadow', 'storm', 'ember', 'frost', 'spark', 'nova', 'zenith',
  'harbor', 'canyon', 'summit', 'grove', 'peak', 'river'
];

// @desc    Generate a random available username
// @route   GET /api/auth/random-username
exports.randomUsername = async (req, res) => {
  try {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    for (let i = 0; i < 10; i++) {
      const candidate = `${pick(ADJECTIVES)}_${pick(NOUNS)}${Math.floor(Math.random() * 100)}`;
      const taken = await User.findOne({ username: candidate });
      if (!taken) {
        return res.json({ username: candidate });
      }
    }

    // Extremely unlikely, but fall back to a numeric suffix
    res.json({ username: `user_${Math.floor(Math.random() * 1000000)}` });
  } catch (error) {
    console.error('RandomUsername error:', error);
    res.status(500).json({ message: 'Could not generate a username' });
  }
};

// @desc    Login
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user?.password || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar || '',
      onboardingComplete: user.onboardingComplete,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed. Please try again.' });
  }
};

// @desc    Start Google OAuth
// @route   GET /api/auth/google
exports.googleAuth = async (req, res) => {
  try {
    const client = getGoogleClient();
    const state = jwt.sign(
      { purpose: 'google-oauth', nonce: Math.random().toString(36).slice(2) },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );
    const url = client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'email', 'profile'],
      state,
      prompt: 'select_account'
    });
    res.redirect(url);
  } catch (error) {
    console.error('Google auth start error:', error.message);
    res.status(503).json({ message: 'Google sign-in is not configured on the server.' });
  }
};

// @desc    Handle Google OAuth callback
// @route   GET /api/auth/google/callback
exports.googleCallback = async (req, res) => {
  const frontendUrl = (process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');

  try {
    if (!req.query.code || !req.query.state) {
      throw new Error('Missing OAuth callback parameters');
    }

    const state = jwt.verify(req.query.state, process.env.JWT_SECRET);
    if (state.purpose !== 'google-oauth') {
      throw new Error('Invalid OAuth state');
    }

    const client = getGoogleClient();
    const { tokens } = await client.getToken(req.query.code);
    if (!tokens.id_token) throw new Error('Google did not return an ID token');

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      throw new Error('Google account did not provide a verified email');
    }

    const normalizedEmail = payload.email.toLowerCase().trim();

    let user = await User.findOne({
      $or: [{ googleId: payload.sub }, { email: normalizedEmail }]
    });

    if (!user) {
      user = new User({
        googleId: payload.sub,
        username: await generateUsername(),
        email: normalizedEmail,
        avatar: payload.picture || '',
        isVerified: true,
        onboardingComplete: false
      });
      await user.save();
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      if (!user.avatar && payload.picture) user.avatar = payload.picture;
      await user.save();
    }

    const userData = {
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar || '',
      onboardingComplete: user.onboardingComplete,
      token: generateToken(user._id)
    };
    const fragment = new URLSearchParams({
      token: userData.token,
      user: JSON.stringify(userData)
    }).toString();

    res.redirect(`${frontendUrl}/oauth/callback#${fragment}`);
  } catch (error) {
    console.error('Google OAuth callback error:', error.message);
    const message = encodeURIComponent('Google sign-in failed. Please try again.');
    res.redirect(`${frontendUrl}/login?oauthError=${message}`);
  }
};
