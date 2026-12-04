const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { checkCommunityName, createCommunity, getCommunities, getCommunity, joinCommunity, leaveCommunity } = require('../controllers/communityController');

router.use(protect);
router.get('/name-available', checkCommunityName);
router.get('/', getCommunities);
router.post('/', createCommunity);
router.get('/:id', getCommunity);
router.post('/:id/join', joinCommunity);
router.delete('/:id/join', leaveCommunity);

module.exports = router;
