const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getMe, getMyPosts, updateMe, changePassword, completeOnboarding, updatePreferences } = require('../controllers/userController');

router.use(protect);

router.post('/onboarding', completeOnboarding);
router.get('/me/posts', getMyPosts);
router.get('/me', getMe);
router.put('/me', updateMe);
router.put('/me/preferences', updatePreferences);
router.put('/me/password', changePassword);

module.exports = router;
