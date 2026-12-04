const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { preview } = require('../controllers/metadataController');

router.use(protect);
router.post('/preview', preview);

module.exports = router;
