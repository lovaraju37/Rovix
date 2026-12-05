const Community = require('../models/Community');
const Membership = require('../models/Membership');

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
