const CommunityPost = require('../models/CommunityPost');

const normalizeList = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => String(item).trim()).filter(Boolean);
    }

    if (typeof value === 'string') {
        return value
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);
    }

    return [];
};

const isPostOwner = (post, userId) => post.user && post.user.toString() === userId.toString();

// @desc    Get all community posts
// @route   GET /api/community/posts
const getCommunityPosts = async (req, res) => {
    const posts = await CommunityPost.find()
        .populate('user', 'name college targetRole')
        .sort({ createdAt: -1 });

    res.json(posts);
};

// @desc    Create community post
// @route   POST /api/community/posts
const createCommunityPost = async (req, res) => {
    const { company, role, title, content, facilities, tags } = req.body || {};

    if (!company || !title || !content) {
        return res.status(400).json({ message: 'company, title and content are required' });
    }

    const post = await CommunityPost.create({
        user: req.user._id,
        company,
        role: role || '',
        title,
        content,
        facilities: normalizeList(facilities),
        tags: normalizeList(tags),
    });

    const createdPost = await CommunityPost.findById(post._id).populate('user', 'name college targetRole');

    res.status(201).json(createdPost);
};

// @desc    Update community post
// @route   PUT /api/community/posts/:postId
const updateCommunityPost = async (req, res) => {
    const post = await CommunityPost.findById(req.params.postId);

    if (!post) {
        return res.status(404).json({ message: 'Community post not found' });
    }

    if (!isPostOwner(post, req.user._id)) {
        return res.status(403).json({ message: 'Not authorized to edit this post' });
    }

    const { company, role, title, content, facilities, tags } = req.body || {};

    if (!company || !title || !content) {
        return res.status(400).json({ message: 'company, title and content are required' });
    }

    post.company = company;
    post.role = role || '';
    post.title = title;
    post.content = content;
    post.facilities = normalizeList(facilities);
    post.tags = normalizeList(tags);

    const updatedPost = await post.save();
    const populatedPost = await CommunityPost.findById(updatedPost._id).populate('user', 'name college targetRole');

    res.json(populatedPost);
};

// @desc    Delete community post
// @route   DELETE /api/community/posts/:postId
const deleteCommunityPost = async (req, res) => {
    const post = await CommunityPost.findById(req.params.postId);

    if (!post) {
        return res.status(404).json({ message: 'Community post not found' });
    }

    if (!isPostOwner(post, req.user._id)) {
        return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await post.deleteOne();

    res.json({ message: 'Community post deleted successfully' });
};

module.exports = {
    getCommunityPosts,
    createCommunityPost,
    updateCommunityPost,
    deleteCommunityPost,
};