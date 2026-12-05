const Community = require('../models/Community');
const Membership = require('../models/Membership');
const Post = require('../models/Post');
const User = require('../models/User');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.suggest = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (query.length > 100) {
      return res.status(400).json({ message: 'Search query cannot exceed 100 characters' });
    }
    if (query.length < 2) {
      return res.json({ query, users: [], communities: [] });
    }

    const match = new RegExp(escapeRegex(query), 'i');
    const [posts, users, communities] = await Promise.all([
      Post.find({ $or: [{ title: match }, { content: match }, { tags: match }] })
        .select('title community')
        .sort({ createdAt: -1 })
        .limit(3)
        .populate('community', 'name')
        .lean(),
      User.aggregate([
        { $match: { username: match } },
        {
          $lookup: {
            from: Post.collection.name,
            let: { userId: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$author', '$$userId'] } } },
              { $count: 'count' }
            ],
            as: 'postStats'
          }
        },
        {
          $addFields: {
            postCount: { $ifNull: [{ $arrayElemAt: ['$postStats.count', 0] }, 0] }
          }
        },
        { $sort: { postCount: -1, username: 1 } },
        { $limit: 3 },
        { $project: { username: 1, avatar: 1, postCount: 1 } }
      ]),
      Community.aggregate([
        { $match: { $or: [{ name: match }, { description: match }, { preference: match }] } },
        {
          $lookup: {
            from: Membership.collection.name,
            let: { communityId: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$community', '$$communityId'] } } },
              { $count: 'count' }
            ],
            as: 'followerStats'
          }
        },
        {
          $addFields: {
            followerCount: { $ifNull: [{ $arrayElemAt: ['$followerStats.count', 0] }, 0] }
          }
        },
        { $sort: { followerCount: -1, name: 1 } },
        { $limit: 3 },
        { $project: { name: 1, icon: 1, followerCount: 1 } }
      ])
    ]);

    res.json({ query, posts, users, communities });
  } catch (error) {
    console.error('Search suggestions error:', error);
    res.status(500).json({ message: 'Could not load search suggestions' });
  }
};

exports.search = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    const type = String(req.query.type || 'posts');
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 20), 50);

    if (!['posts', 'communities', 'users'].includes(type)) {
      return res.status(400).json({ message: 'Search type must be posts, communities, or users' });
    }
    if (query.length > 100) {
      return res.status(400).json({ message: 'Search query cannot exceed 100 characters' });
    }
    if (query.length < 2) {
      return res.json({ results: [], page, totalPages: 0, total: 0 });
    }

    const match = new RegExp(escapeRegex(query), 'i');
    let filter;
    let resultsQuery;
    let sort;

    if (type === 'communities') {
      filter = { $or: [{ name: match }, { description: match }, { preference: match }] };
      sort = { membersCount: -1, createdAt: -1 };
      resultsQuery = Community.find(filter).sort(sort);
    } else if (type === 'users') {
      filter = { $or: [{ username: match }, { bio: match }] };
      sort = { createdAt: -1 };
      resultsQuery = User.find(filter).select('username avatar bio createdAt').sort(sort);
    } else {
      filter = { $or: [{ title: match }, { content: match }, { tags: match }] };
      sort = { createdAt: -1 };
      resultsQuery = Post.find(filter)
        .sort(sort)
        .populate('author', 'username avatar')
        .populate('community', 'name');
    }

    const [results, total] = await Promise.all([
      resultsQuery.skip((page - 1) * limit).limit(limit).lean(),
      (type === 'communities' ? Community : type === 'users' ? User : Post).countDocuments(filter)
    ]);

    res.json({
      results,
      page,
      totalPages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Could not search' });
  }
};
