const User = require('../models/User');
const Post = require('../models/Post');
const bcrypt = require('bcryptjs');

// @desc    Complete onboarding (set username + preferences)
// @route   POST /api/users/onboarding
exports.completeOnboarding = async (req, res) => {
  try {
    const { username, preferences } = req.body;

    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }

    const trimmed = String(username).trim();

    if (trimmed.length < 3 || trimmed.length > 30) {
      return res.status(400).json({ message: 'Username must be between 3 and 30 characters' });
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      return res.status(400).json({ message: 'Only letters, numbers and underscores are allowed' });
    }

    const taken = await User.findOne({ username: trimmed, _id: { $ne: req.user._id } });
    if (taken) {
      return res.status(400).json({ message: 'That username is already taken' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          username: trimmed,
          preferences: Array.isArray(preferences) ? preferences.slice(0, 20) : [],
          onboardingComplete: true
        }
      },
      { new: true }
    ).select('-password');

    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar || '',
      preferences: user.preferences,
      onboardingComplete: user.onboardingComplete
    });
  } catch (error) {
    console.error('CompleteOnboarding error:', error);
    res.status(500).json({ message: 'Could not complete onboarding' });
  }
};

// @desc    Get current user profile
// @route   GET /api/users/me
exports.getMe = async (req, res) => {
  try {
    const user = req.user; // set by protect middleware

    const postCount = await Post.countDocuments({ author: user._id });

    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar || '',
      bio: user.bio || '',
      preferences: user.preferences || [],
      onboardingComplete: user.onboardingComplete,
      postCount,
      createdAt: user.createdAt
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ message: 'Could not load your profile' });
  }
};

// @desc    Get current user's recent posts
// @route   GET /api/users/me/posts
exports.getMyPosts = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 6, 24);

    const posts = await Post.find({ author: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('community', 'name')
      .lean();

    res.json(posts.map((p) => ({
      _id: p._id,
      title: p.title,
      postType: p.postType,
      thumbnail: p.metadata?.thumbnail || '',
      siteName: p.metadata?.siteName || '',
      score: p.votes?.score || 0,
      commentCount: p.commentCount || 0,
      community: p.community?.name || '',
      createdAt: p.createdAt
    })));
  } catch (error) {
    console.error('GetMyPosts error:', error);
    res.status(500).json({ message: 'Could not load your posts' });
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/me
exports.updateMe = async (req, res) => {
  try {
    const { username, bio, avatar } = req.body;
    const updates = {};

    // Username
    if (username !== undefined) {
      const trimmed = String(username).trim();
      if (trimmed.length < 3 || trimmed.length > 30) {
        return res.status(400).json({ message: 'Username must be between 3 and 30 characters' });
      }
      if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
        return res.status(400).json({ message: 'Username can only contain letters, numbers and underscores' });
      }

      const taken = await User.findOne({ username: trimmed, _id: { $ne: req.user._id } });
      if (taken) {
        return res.status(400).json({ message: 'That username is already taken' });
      }
      updates.username = trimmed;
    }

    // Bio
    if (bio !== undefined) {
      const trimmedBio = String(bio).trim();
      if (trimmedBio.length > 160) {
        return res.status(400).json({ message: 'Bio cannot exceed 160 characters' });
      }
      updates.bio = trimmedBio;
    }

    // Avatar (image URL)
    if (avatar !== undefined) {
      const trimmedAvatar = String(avatar).trim();
      if (trimmedAvatar && !/^https?:\/\/.+/i.test(trimmedAvatar)) {
        return res.status(400).json({ message: 'Avatar must be a valid http(s) image URL' });
      }
      updates.avatar = trimmedAvatar;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true, context: 'query' }
    ).select('-password');

    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar || '',
      bio: user.bio || '',
      createdAt: user.createdAt
    });
  } catch (error) {
    console.error('UpdateMe error:', error);
    res.status(500).json({ message: 'Could not update your profile' });
  }
};

// @desc    Change password
// @route   PUT /api/users/me/password
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Assigning the plaintext triggers the pre-save hash
    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('ChangePassword error:', error);
    res.status(500).json({ message: 'Could not change your password' });
  }
};

// @desc    Update topic preferences
// @route   PUT /api/users/me/preferences
exports.updatePreferences = async (req, res) => {
  try {
    const { preferences } = req.body;
    if (!Array.isArray(preferences)) {
      return res.status(400).json({ message: 'Preferences must be an array' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { preferences: preferences.slice(0, 20) } },
      { new: true }
    ).select('-password');

    res.json({ preferences: user.preferences });
  } catch (error) {
    console.error('UpdatePreferences error:', error);
    res.status(500).json({ message: 'Could not update preferences' });
  }
};
