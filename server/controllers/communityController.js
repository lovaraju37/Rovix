const Community = require('../models/Community');
const Membership = require('../models/Membership');
const multer = require('multer');
const cloudinaryService = require('../services/cloudinaryService');

const COMMUNITY_IMAGE_LIMIT = 5 * 1024 * 1024;
const parseCommunityImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: COMMUNITY_IMAGE_LIMIT, files: 2, fields: 5, fieldSize: 2048, parts: 7 },
  fileFilter: (req, file, callback) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(new Error('Images must be JPEG, PNG, WebP, or GIF files'));
    }
    return callback(null, true);
  }
}).fields([
  { name: 'icon', maxCount: 1 },
  { name: 'banner', maxCount: 1 }
]);

exports.parseCommunityImages = (req, res, next) => {
  parseCommunityImages(req, res, (error) => {
    if (!error) return next();
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({
      message: error.code === 'LIMIT_FILE_SIZE'
        ? 'Each community image must be 5 MB or smaller'
        : error.message
    });
  });
};

exports.createCommunity = async (req, res) => {
  try {
    const { preference, name, description } = req.body;

    if (!preference || !String(preference).trim()) {
      return res.status(400).json({ message: 'Please choose what the community is about' });
    }

    const trimmedName = String(name || '').trim();
    if (trimmedName.length < 3) {
      return res.status(400).json({ message: 'Community name must be at least 3 characters' });
    }
    if (trimmedName.length > 21) {
      return res.status(400).json({ message: 'Community name cannot exceed 21 characters' });
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmedName)) {
      return res.status(400).json({ message: 'Community name can only contain letters, numbers and underscores' });
    }

    const trimmedDescription = String(description || '').trim();
    if (!trimmedDescription) {
      return res.status(400).json({ message: 'About is required' });
    }
    if (trimmedDescription.length > 500) {
      return res.status(400).json({ message: 'About cannot exceed 500 characters' });
    }

    const existing = await Community.findOne({ name: trimmedName });
    if (existing) {
      return res.status(400).json({ message: 'That community name is already taken' });
    }

    const community = await Community.create({
      name: trimmedName,
      description: trimmedDescription,
      creator: req.user._id,
      preference: String(preference).trim()
    });

    await Membership.create({
      user: req.user._id,
      community: community._id,
      role: 'admin'
    });

    res.status(201).json(community);
  } catch (error) {
    console.error('CreateCommunity error:', error);
    res.status(500).json({ message: 'Could not create the community' });
  }
};

exports.getCommunities = async (req, res) => {
  try {
    const communities = await Community.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(communities);
  } catch (error) {
    console.error('GetCommunities error:', error);
    res.status(500).json({ message: 'Could not load communities' });
  }
};

exports.getJoinedCommunities = async (req, res) => {
  try {
    const communityIds = await Membership.distinct('community', { user: req.user._id });
    const communities = await Community.find({ _id: { $in: communityIds } })
      .sort({ name: 1 })
      .lean();
    res.json(communities);
  } catch (error) {
    console.error('GetJoinedCommunities error:', error);
    res.status(500).json({ message: 'Could not load your communities' });
  }
};

exports.getSuggestedCommunities = async (req, res) => {
  try {
    const communityIds = await Membership.distinct('community', { user: req.user._id });
    const communities = await Community.find({ _id: { $nin: communityIds } })
      .sort({ membersCount: -1, createdAt: -1 })
      .limit(20)
      .lean();
    res.json(communities);
  } catch (error) {
    console.error('GetSuggestedCommunities error:', error);
    res.status(500).json({ message: 'Could not load community suggestions' });
  }
};

exports.getCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('creator', 'username avatar')
      .lean();
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const membership = await Membership.findOne({ user: req.user._id, community: community._id }).lean();
    res.json({ ...community, isJoined: Boolean(membership), membershipRole: membership?.role || null });
  } catch (error) {
    console.error('GetCommunity error:', error);
    res.status(500).json({ message: 'Could not load the community' });
  }
};

exports.updateCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });
    if (String(community.creator) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the community creator can change its settings' });
    }

    const updates = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length < 3 || name.length > 21 || !/^[a-zA-Z0-9_]+$/.test(name)) {
        return res.status(400).json({
          message: 'Community name must be 3–21 characters and use only letters, numbers, and underscores'
        });
      }

      const duplicate = await Community.findOne({ name, _id: { $ne: community._id } });
      if (duplicate) return res.status(409).json({ message: 'That community name is already taken' });
      updates.name = name;
    }

    if (req.body.description !== undefined) {
      const description = String(req.body.description).trim();
      if (!description) return res.status(400).json({ message: 'Description is required' });
      if (description.length > 500) {
        return res.status(400).json({ message: 'Description cannot exceed 500 characters' });
      }
      updates.description = description;
    }

    if (req.body.preference !== undefined) {
      const preference = String(req.body.preference).trim();
      if (!preference) return res.status(400).json({ message: 'Please choose what the community is about' });
      updates.preference = preference;
    }

    if (req.body.removeIcon === 'true') updates.icon = '';
    if (req.body.removeBanner === 'true') updates.banner = '';

    const icon = req.files?.icon?.[0];
    const banner = req.files?.banner?.[0];
    if (icon) updates.icon = await cloudinaryService.uploadImage(icon);
    if (banner) updates.banner = await cloudinaryService.uploadImage(banner);

    const updatedCommunity = await Community.findByIdAndUpdate(
      community._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('creator', 'username avatar').lean();
    if (!updatedCommunity) return res.status(404).json({ message: 'Community not found' });

    const membership = await Membership.findOne({
      user: req.user._id,
      community: community._id
    }).lean();

    res.json({
      ...updatedCommunity,
      isJoined: Boolean(membership),
      membershipRole: membership?.role || null
    });
  } catch (error) {
    console.error('UpdateCommunity error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'That community name is already taken' });
    }
    res.status(error.status || 500).json({
      message: error.status ? error.message : 'Could not update community settings'
    });
  }
};

exports.joinCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const existing = await Membership.findOne({ user: req.user._id, community: community._id });
    if (!existing) {
      await Membership.create({ user: req.user._id, community: community._id, role: 'member' });
      await Community.findByIdAndUpdate(community._id, { $inc: { membersCount: 1 } });
    }
    res.json({ joined: true });
  } catch (error) {
    console.error('JoinCommunity error:', error);
    res.status(500).json({ message: 'Could not join the community' });
  }
};

exports.leaveCommunity = async (req, res) => {
  try {
    const membership = await Membership.findOneAndDelete({ user: req.user._id, community: req.params.id });
    if (membership) {
      await Community.updateOne({ _id: req.params.id }, { $inc: { membersCount: -1 } });
      await Community.updateOne({ _id: req.params.id, membersCount: { $lt: 0 } }, { $set: { membersCount: 0 } });
    }
    res.json({ joined: false });
  } catch (error) {
    console.error('LeaveCommunity error:', error);
    res.status(500).json({ message: 'Could not leave the community' });
  }
};

exports.checkCommunityName = async (req, res) => {
  try {
    const trimmedName = String(req.query.name || '').trim();

    if (trimmedName.length < 3 || trimmedName.length > 21) {
      return res.json({ available: false, reason: 'Community name must be between 3 and 21 characters' });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(trimmedName)) {
      return res.json({ available: false, reason: 'Only letters, numbers and underscores are allowed' });
    }

    const existing = await Community.findOne({ name: trimmedName });
    res.json({
      available: !existing,
      reason: existing ? 'That community name is already taken' : null
    });
  } catch (error) {
    console.error('CheckCommunityName error:', error);
    res.status(500).json({ message: 'Could not check the community name' });
  }
};
