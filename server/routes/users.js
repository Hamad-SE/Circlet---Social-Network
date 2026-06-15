const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Notification = require("../models/Notification");
const auth = require("../middleware/auth");

// GET /api/users/search?q=
router.get("/search", auth, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { username: { $regex: q, $options: "i" } },
      ],
      _id: { $ne: req.userId },
    }).select("name username avatar bio");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id - view profile (respects privacy)
router.get("/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate("friends", "name username avatar")
      .select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const isSelf = req.userId === req.params.id;
    const isFriend = user.friends.some((f) => f._id.toString() === req.userId);

    if (user.privacy.profileVisibility === "private" && !isSelf) {
      return res.status(403).json({ message: "This profile is private" });
    }
    if (user.privacy.profileVisibility === "friends" && !isSelf && !isFriend) {
      return res.status(403).json({ message: "This profile is only visible to friends" });
    }

    const data = user.toObject();
    if (!user.privacy.showEmail && !isSelf) delete data.email;

    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/users/me - update own profile
router.put("/me", auth, async (req, res) => {
  try {
    const { name, bio, avatar, cover, privacy } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (bio !== undefined) update.bio = bio;
    if (avatar !== undefined) update.avatar = avatar;
    if (cover !== undefined) update.cover = cover;
    if (privacy !== undefined) update.privacy = privacy;

    const user = await User.findByIdAndUpdate(req.userId, update, {
      new: true,
      runValidators: true,
    });
    res.json(user.toSafeObject());
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/users/:id/friend-request - send a friend request
router.post("/:id/friend-request", auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.userId) {
      return res.status(400).json({ message: "Cannot friend yourself" });
    }

    const [me, target] = await Promise.all([
      User.findById(req.userId),
      User.findById(targetId),
    ]);
    if (!target) return res.status(404).json({ message: "User not found" });

    if (me.friends.includes(targetId)) {
      return res.status(400).json({ message: "Already friends" });
    }
    if (me.sentRequests.includes(targetId)) {
      return res.status(400).json({ message: "Request already sent" });
    }

    // If target already sent me a request, auto-accept
    if (me.friendRequests.includes(targetId)) {
      me.friends.push(targetId);
      target.friends.push(req.userId);
      me.friendRequests = me.friendRequests.filter((id) => id.toString() !== targetId);
      target.sentRequests = target.sentRequests.filter((id) => id.toString() !== req.userId);
      await Promise.all([me.save(), target.save()]);

      const notif = await Notification.create({
        recipient: targetId,
        sender: req.userId,
        type: "friend_accept",
        message: `${me.name} accepted your friend request`,
      });

      req.app.get("io")?.to(`user:${targetId}`).emit("notification", notif);
      return res.json({ status: "friends" });
    }

    me.sentRequests.push(targetId);
    target.friendRequests.push(req.userId);
    await Promise.all([me.save(), target.save()]);

    const notif = await Notification.create({
      recipient: targetId,
      sender: req.userId,
      type: "friend_request",
      message: `${me.name} sent you a friend request`,
    });

    req.app.get("io")?.to(`user:${targetId}`).emit("notification", notif);

    res.json({ status: "request_sent" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users/:id/friend-accept - accept incoming friend request
router.post("/:id/friend-accept", auth, async (req, res) => {
  try {
    const requesterId = req.params.id;
    const [me, requester] = await Promise.all([
      User.findById(req.userId),
      User.findById(requesterId),
    ]);
    if (!requester) return res.status(404).json({ message: "User not found" });

    if (!me.friendRequests.includes(requesterId)) {
      return res.status(400).json({ message: "No pending request from this user" });
    }

    me.friends.push(requesterId);
    requester.friends.push(req.userId);
    me.friendRequests = me.friendRequests.filter((id) => id.toString() !== requesterId);
    requester.sentRequests = requester.sentRequests.filter((id) => id.toString() !== req.userId);

    await Promise.all([me.save(), requester.save()]);

    const notif = await Notification.create({
      recipient: requesterId,
      sender: req.userId,
      type: "friend_accept",
      message: `${me.name} accepted your friend request`,
    });

    req.app.get("io")?.to(`user:${requesterId}`).emit("notification", notif);

    res.json({ status: "friends" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/users/:id/friend - remove friend / reject / cancel request
router.delete("/:id/friend", auth, async (req, res) => {
  try {
    const otherId = req.params.id;
    const [me, other] = await Promise.all([
      User.findById(req.userId),
      User.findById(otherId),
    ]);
    if (!other) return res.status(404).json({ message: "User not found" });

    me.friends = me.friends.filter((id) => id.toString() !== otherId);
    other.friends = other.friends.filter((id) => id.toString() !== req.userId);
    me.friendRequests = me.friendRequests.filter((id) => id.toString() !== otherId);
    me.sentRequests = me.sentRequests.filter((id) => id.toString() !== otherId);
    other.friendRequests = other.friendRequests.filter((id) => id.toString() !== req.userId);
    other.sentRequests = other.sentRequests.filter((id) => id.toString() !== req.userId);

    await Promise.all([me.save(), other.save()]);
    res.json({ status: "removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
