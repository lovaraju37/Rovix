const express = require('express');
const router = express.Router();
const { register, verifyOTP, resendOTP, login, checkUsername, randomUsername } = require('../controllers/authController');

router.post('/register', register);
router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/login', login);
router.get('/username-available', checkUsername);
router.get('/random-username', randomUsername);

module.exports = router;
