const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'targetType'
  },
  targetType: {
    type: String,
    required: true,
    enum: ['Post', 'Comment']
  },
  voteType: {
    type: Number,
    enum: [1, -1], // 1 for upvote, -1 for downvote
    required: true
  }
}, {
  timestamps: true
});

// Compound index to prevent multiple votes by same user on same target
voteSchema.index({ user: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model('Vote', voteSchema);
