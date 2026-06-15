import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import api from "../api";

function timeAgo(date) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function PostCard({ post, onUpdate, onDelete }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const liked = post.likes?.some((id) => id === user?._id || id?._id === user?._id);
  const isAuthor = post.author?._id === user?._id;

  const toggleLike = async () => {
    const res = await api.put(`/posts/${post._id}/like`);
    onUpdate(res.data);
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/posts/${post._id}/comment`, { text: commentText });
      onUpdate(res.data);
      setCommentText("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    await api.delete(`/posts/${post._id}`);
    onDelete(post._id);
  };

  return (
    <div className="card post">
      <div className="post-header">
        <div onClick={() => navigate(`/profile/${post.author?._id}`)} style={{ cursor: "pointer" }}>
          <Avatar user={post.author} />
        </div>
        <div>
          <div
            className="author-name"
            onClick={() => navigate(`/profile/${post.author?._id}`)}
            style={{ cursor: "pointer" }}
          >
            {post.author?.name}
          </div>
          <div className="post-meta">
            {timeAgo(post.createdAt)} · {post.visibility === "friends" ? "👥 Friends" : "🌍 Public"}
          </div>
        </div>
        {isAuthor && (
          <button className="post-delete" onClick={handleDelete}>
            Delete
          </button>
        )}
      </div>

      {post.text && <div className="post-text">{post.text}</div>}

      {post.media && (
        <div className="post-media">
          {post.mediaType === "video" ? (
            <video src={post.media} controls />
          ) : (
            <img src={post.media} alt="Post media" />
          )}
        </div>
      )}

      <div className="post-stats">
        <span>❤️ {post.likes?.length || 0} likes</span>
        <span>{post.comments?.length || 0} comments</span>
      </div>

      <div className="post-actions">
        <button className={`post-action-btn ${liked ? "liked" : ""}`} onClick={toggleLike}>
          {liked ? "❤️ Liked" : "🤍 Like"}
        </button>
        <button className="post-action-btn" onClick={() => setShowComments((s) => !s)}>
          💬 Comment
        </button>
      </div>

      {showComments && (
        <div className="comments">
          {post.comments?.map((c) => (
            <div className="comment" key={c._id}>
              <Avatar user={c.user} size="small" />
              <div className="comment-bubble">
                <span className="c-name">{c.user?.name}</span>
                {c.text}
              </div>
            </div>
          ))}

          <form className="comment-form" onSubmit={submitComment}>
            <Avatar user={user} size="small" />
            <input
              type="text"
              placeholder="Write a comment…"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" disabled={submitting}>
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
