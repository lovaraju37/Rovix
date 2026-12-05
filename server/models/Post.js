const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [300, 'Title cannot exceed 300 characters']
  },
  content: {
    type: String,
    trim: true
  },
  url: {
    type: String,
    trim: true
  },
  postType: {
    type: String,
    enum: ['link', 'video', 'text'],
    required: true
  },
  metadata: {
    thumbnail: String,
    siteName: String,
    videoPlatform: String,
    embedUrl: String
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  community: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    default: null
  },
  votes: {
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    score: { type: Number, default: 0 }
  },
  commentCount: {
    type: Number,
    default: 0
  },
  tags: {
    type: [String],
    default: []
  }
}, {
  timestamps: true
});

// Index for search
postSchema.index({ title: 'text', content: 'text' });
postSchema.index({ author: 1 });

module.exports = mongoose.model('Post', postSchema);
