const express = require("express");
const router = express.Router();
const Post = require("../models/Post");
const User = require("../models/User");
const Notification = require("../models/Notification");
const auth = require("../middleware/auth");

// GET /api/posts - feed (own posts + friends' posts, respecting visibility)
router.get("/", auth, async (req, res) => {
  try {
    const me = await User.findById(req.userId);
    const friendIds = me.friends.map((f) => f.toString());
    const visibleAuthorIds = [...friendIds, req.userId];

    const posts = await Post.find({
      $or: [
        { author: req.userId },
        { author: { $in: friendIds }, visibility: { $in: ["public", "friends"] } },
        { visibility: "public", author: { $nin: [req.userId, ...friendIds] } },
      ],
    })
      .populate("author", "name username avatar")
      .populate("comments.user", "name username avatar")
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/posts/user/:userId - posts by a specific user
router.get("/user/:userId", auth, async (req, res) => {
  try {
    const posts = await Post.find({ author: req.params.userId })
      .populate("author", "name username avatar")
      .populate("comments.user", "name username avatar")
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/posts - create a post
router.post("/", auth, async (req, res) => {
  try {
    const { text, media, mediaType, visibility } = req.body;
    if (!text && !media) {
      return res.status(400).json({ message: "Post must have text or media" });
    }

    const post = await Post.create({
      author: req.userId,
      text: text || "",
      media: media || "",
      mediaType: mediaType || "none",
      visibility: visibility || "public",
    });

    const populated = await post.populate("author", "name username avatar");

    req.app.get("io")?.emit("newPost", populated);

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/posts/:id
router.delete("/:id", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }
    await post.deleteOne();
    res.json({ message: "Post deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/posts/:id/like - toggle like
router.put("/:id/like", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const liked = post.likes.some((id) => id.toString() === req.userId);
    if (liked) {
      post.likes = post.likes.filter((id) => id.toString() !== req.userId);
    } else {
      post.likes.push(req.userId);

      if (post.author.toString() !== req.userId) {
        const me = await User.findById(req.userId);
        const notif = await Notification.create({
          recipient: post.author,
          sender: req.userId,
          type: "like",
          post: post._id,
          message: `${me.name} liked your post`,
        });
        req.app.get("io")?.to(`user:${post.author}`).emit("notification", notif);
      }
    }

    await post.save();
    const populated = await post.populate("author", "name username avatar");

    req.app.get("io")?.emit("postUpdated", populated);

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/posts/:id/comment - add comment
router.post("/:id/comment", auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    post.comments.push({ user: req.userId, text: text.trim() });
    await post.save();

    if (post.author.toString() !== req.userId) {
      const me = await User.findById(req.userId);
      const notif = await Notification.create({
        recipient: post.author,
        sender: req.userId,
        type: "comment",
        post: post._id,
        message: `${me.name} commented on your post`,
      });
      req.app.get("io")?.to(`user:${post.author}`).emit("notification", notif);
    }

    const populated = await Post.findById(post._id)
      .populate("author", "name username avatar")
      .populate("comments.user", "name username avatar");

    req.app.get("io")?.emit("postUpdated", populated);

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
