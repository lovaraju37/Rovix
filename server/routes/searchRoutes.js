const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { search, suggest } = require('../controllers/searchController');

router.get('/suggestions', protect, suggest);
router.get('/', protect, search);

module.exports = router;
