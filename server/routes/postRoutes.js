const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createPost, getPosts, updatePost, deletePost } = require('../controllers/postController');

router.get('/', protect, getPosts);
router.post('/', protect, createPost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

module.exports = router;
