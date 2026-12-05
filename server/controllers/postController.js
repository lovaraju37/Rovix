const Post = require('../models/Post');
const Community = require('../models/Community');
const Membership = require('../models/Membership');
const metadataService = require('../services/metadataService');

// @desc    Create a post
// @route   POST /api/posts
exports.createPost = async (req, res) => {
  try {
    const { title, url, description, tags, communityId } = req.body;

    // --- Validation ---
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (title.trim().length > 300) {
      return res.status(400).json({ message: 'Title cannot exceed 300 characters' });
    }
    if (!url || !url.trim()) {
      return res.status(400).json({ message: 'A link or media URL is required' });
    }

    // --- URL validation (SSRF-safe) ---
    let validatedUrl;
    try {
      const normalizedUrl = metadataService.normalizeMediaInput(url);
      validatedUrl = metadataService.validateUrl(normalizedUrl);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    // --- Community check (optional) ---
    let community = null;
    if (communityId) {
      community = await Community.findById(communityId);
      if (!community) {
        return res.status(404).json({ message: 'Community not found' });
      }
    }

    // --- Fetch metadata / detect type ---
    let postType = 'link';
    let metadata = {};
    let postUrl = validatedUrl;

    const directVideo = metadataService.isDirectVideoUrl(validatedUrl);
    const video = directVideo
      ? { platform: 'direct', embedUrl: validatedUrl, thumbnail: null }
      : metadataService.detectVideo(validatedUrl);
    const isImage = metadataService.isImageUrl(validatedUrl);

    if (video) {
      postType = 'video';
      metadata.videoPlatform = video.platform;
      metadata.embedUrl = video.embedUrl;
    } else if (isImage) {
      postType = 'link'; // store as link; thumbnail is the URL itself
      metadata.thumbnail = validatedUrl;
    }

    // Fetch OG metadata for link posts (and videos, to get thumbnail/title)
    try {
      const ogData = await metadataService.getPreview(validatedUrl);
      postUrl = ogData.url || validatedUrl;
      metadata.thumbnail = ogData.image || metadata.thumbnail || '';
      metadata.siteName = ogData.siteName || '';
      if (ogData.postType === 'video') {
        postType = 'video';
        metadata.embedUrl = ogData.embedUrl || metadata.embedUrl;
        metadata.videoPlatform = ogData.videoPlatform || metadata.videoPlatform;
      }
    } catch {
      // Metadata fetch is best-effort — post still gets created without it
    }

    // --- Tags ---
    const cleanTags = Array.isArray(tags)
      ? tags
          .map((t) => String(t).trim().toLowerCase().replace(/[^a-z0-9-]/g, ''))
          .filter(Boolean)
          .slice(0, 5)
      : [];

    // --- Create post ---
    const post = await Post.create({
      title: title.trim(),
      content: description?.trim() || '',
      url: postUrl,
      postType,
      metadata,
      tags: cleanTags,
      author: req.user._id,
      community: community?._id || null
    });

    await post.populate('author', 'username avatar');
    if (community) await post.populate('community', 'name');

    res.status(201).json({
      _id: post._id,
      title: post.title,
      content: post.content,
      url: post.url,
      postType: post.postType,
      metadata: post.metadata,
      tags: post.tags,
      author: post.author,
      community: post.community,
      votes: post.votes,
      commentCount: post.commentCount,
      createdAt: post.createdAt
    });
  } catch (error) {
    console.error('CreatePost error:', error);
    res.status(500).json({ message: 'Could not create the post' });
  }
};

// @desc    Get posts (home feed)
// @route   GET /api/posts
exports.getPosts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = req.query.communityId
      ? { community: req.query.communityId }
      : { community: { $in: await Membership.distinct('community', { user: req.user._id }) } };
    const sort = req.query.sort === 'top'
      ? { 'votes.score': -1, createdAt: -1 }
      : req.query.sort === 'oldest'
        ? { createdAt: 1 }
        : { createdAt: -1 };

    const posts = await Post.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar')
      .populate('community', 'name')
      .lean();

    const total = await Post.countDocuments(filter);

    res.json({
      posts,
      page,
      totalPages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error('GetPosts error:', error);
    res.status(500).json({ message: 'Could not load posts' });
  }
};

// @desc    Update a post title
// @route   PUT /api/posts/:id
exports.updatePost = async (req, res) => {
  try {
    const { title } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (title.trim().length > 300) {
      return res.status(400).json({ message: 'Title cannot exceed 300 characters' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit your own posts' });
    }

    post.title = title.trim();
    await post.save();
    await post.populate('author', 'username avatar');
    await post.populate('community', 'name');

    res.json(post);
  } catch (error) {
    console.error('UpdatePost error:', error);
    res.status(500).json({ message: 'Could not update the post' });
  }
};

// @desc    Delete a post
// @route   DELETE /api/posts/:id
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own posts' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('DeletePost error:', error);
    res.status(500).json({ message: 'Could not delete the post' });
  }
};
