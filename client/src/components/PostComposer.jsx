import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import api from "../api";

export default function PostComposer({ onPostCreated }) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [media, setMedia] = useState("");
  const [mediaType, setMediaType] = useState("none");
  const [visibility, setVisibility] = useState("public");
  const [posting, setPosting] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim() && !media.trim()) return;
    setPosting(true);
    try {
      const res = await api.post("/posts", { text, media, mediaType, visibility });
      onPostCreated(res.data);
      setText("");
      setMedia("");
      setMediaType("none");
      setVisibility("public");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="card composer">
      <div className="composer-row">
        <Avatar user={user} />
        <textarea
          placeholder={`What's on your mind, ${user?.name?.split(" ")[0]}?`}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div className="composer-options">
        <input
          type="text"
          placeholder="Image/video URL (optional)"
          value={media}
          onChange={(e) => {
            setMedia(e.target.value);
            if (e.target.value && mediaType === "none") setMediaType("image");
            if (!e.target.value) setMediaType("none");
          }}
        />
        {media && (
          <select value={mediaType} onChange={(e) => setMediaType(e.target.value)}>
            <option value="image">Image</option>
            <option value="video">Video</option>
          </select>
        )}
        <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
          <option value="public">🌍 Public</option>
          <option value="friends">👥 Friends</option>
        </select>
      </div>

      <div className="composer-footer">
        <button
          className="btn-primary"
          onClick={handleSubmit}
          disabled={posting || (!text.trim() && !media.trim())}
        >
          {posting ? "Posting…" : "Post"}
        </button>
      </div>
    </div>
  );
}
