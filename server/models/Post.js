const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, default: "", maxlength: 2000 },
    media: { type: String, default: "" }, // image/video URL or uploaded path
    mediaType: { type: String, enum: ["none", "image", "video"], default: "none" },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
    visibility: {
      type: String,
      enum: ["public", "friends"],
      default: "public",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Post", postSchema);
