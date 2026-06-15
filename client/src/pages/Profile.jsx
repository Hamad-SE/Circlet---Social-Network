import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import TopNav from "../components/TopNav";
import LeftSidebar from "../components/LeftSidebar";
import PostComposer from "../components/PostComposer";
import PostCard from "../components/PostCard";
import Avatar from "../components/Avatar";
import api from "../api";

export default function Profile() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState("");

  const tab = searchParams.get("tab") || "posts";
  const isSelf = id === user?._id;

  useEffect(() => {
    setLoading(true);
    setError("");
    setProfile(null);
    setPosts([]);

    Promise.all([api.get(`/users/${id}`), api.get(`/posts/user/${id}`)])
      .then(([p, posts]) => {
        setProfile(p.data);
        setPosts(posts.data);
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load profile"))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePostCreated = (post) => setPosts((prev) => [post, ...prev]);
  const handleUpdate = (updated) => setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
  const handleDelete = (postId) => setPosts((prev) => prev.filter((p) => p._id !== postId));

  const friendStatus = () => {
    if (isSelf) return "self";
    if (user?.friends?.includes(id)) return "friends";
    if (user?.sentRequests?.includes(id)) return "pending";
    if (user?.friendRequests?.includes(id)) return "respond";
    return "none";
  };

  const sendRequest = async () => {
    const res = await api.post(`/users/${id}/friend-request`);
    setActionMsg(res.data.status === "friends" ? "You are now friends!" : "Friend request sent");
    const me = await api.get("/auth/me");
    updateUser(me.data);
  };

  const acceptRequest = async () => {
    await api.post(`/users/${id}/friend-accept`);
    const me = await api.get("/auth/me");
    updateUser(me.data);
  };

  const removeFriend = async () => {
    await api.delete(`/users/${id}/friend`);
    const me = await api.get("/auth/me");
    updateUser(me.data);
  };

  const renderFriendButton = () => {
    const status = friendStatus();
    if (status === "self") return null;
    if (status === "friends")
      return (
        <button className="btn-secondary" onClick={removeFriend}>
          ✓ Friends — Remove
        </button>
      );
    if (status === "pending")
      return (
        <button className="btn-secondary" onClick={removeFriend}>
          Request Sent — Cancel
        </button>
      );
    if (status === "respond")
      return (
        <button className="btn-primary" onClick={acceptRequest}>
          Accept Friend Request
        </button>
      );
    return (
      <button className="btn-primary" onClick={sendRequest}>
        + Add Friend
      </button>
    );
  };

  if (loading) {
    return (
      <>
        <TopNav />
        <div className="layout">
          <LeftSidebar />
          <main className="feed">
            <p className="loading-state">Loading profile…</p>
          </main>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <TopNav />
        <div className="layout">
          <LeftSidebar />
          <main className="feed">
            <div className="error-banner">{error}</div>
          </main>
        </div>
      </>
    );
  }

  return (
    <>
      <TopNav />
      <div className="layout">
        <LeftSidebar />

        <main className="feed">
          <div className="profile-header">
            <div
              className="profile-cover"
              style={profile.cover ? { backgroundImage: `url(${profile.cover})`, backgroundSize: "cover" } : undefined}
            />
            <div className="profile-info">
              <Avatar user={profile} size="large" />
              <div className="info-text">
                <h2>{profile.name}</h2>
                <div className="username">@{profile.username}</div>
              </div>
              <div className="profile-actions">{renderFriendButton()}</div>
            </div>
            {profile.bio && <div className="profile-bio">{profile.bio}</div>}
            <div className="profile-stats">
              <span><strong>{profile.friends?.length || 0}</strong> friends</span>
              <span><strong>{posts.length}</strong> posts</span>
              {profile.email && <span>{profile.email}</span>}
            </div>
            {actionMsg && <div className="error-banner" style={{ background: "#e8edff", borderColor: "#4c6ef5", color: "#4c6ef5", margin: "0 20px 16px" }}>{actionMsg}</div>}
          </div>

          {isSelf && (
            <div className="tabs">
              <button className={`tab-btn ${tab === "posts" ? "active" : ""}`} onClick={() => setSearchParams({ tab: "posts" })}>
                Posts
              </button>
              <button className={`tab-btn ${tab === "friends" ? "active" : ""}`} onClick={() => setSearchParams({ tab: "friends" })}>
                Friends
              </button>
              <button className={`tab-btn ${tab === "settings" ? "active" : ""}`} onClick={() => setSearchParams({ tab: "settings" })}>
                Privacy Settings
              </button>
            </div>
          )}

          {tab === "posts" && (
            <>
              {isSelf && <PostComposer onPostCreated={handlePostCreated} />}
              {posts.length === 0 ? (
                <p className="empty-state">No posts yet.</p>
              ) : (
                posts.map((post) => (
                  <PostCard key={post._id} post={post} onUpdate={handleUpdate} onDelete={handleDelete} />
                ))
              )}
            </>
          )}

          {tab === "friends" && isSelf && (
            <div className="card">
              <div className="side-title">Your Friends ({profile.friends?.length || 0})</div>
              {profile.friends?.length === 0 ? (
                <p className="empty-state">No friends yet. Use search to find people!</p>
              ) : (
                profile.friends.map((f) => (
                  <div className="friend-row" key={f._id}>
                    <Avatar user={f} size="small" />
                    <span className="name">{f.name}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "settings" && isSelf && <PrivacySettings profile={profile} setProfile={setProfile} updateUser={updateUser} />}
        </main>
      </div>
    </>
  );
}

function PrivacySettings({ profile, setProfile, updateUser }) {
  const [form, setForm] = useState({
    name: profile.name,
    bio: profile.bio || "",
    avatar: profile.avatar || "",
    cover: profile.cover || "",
    profileVisibility: profile.privacy?.profileVisibility || "public",
    showEmail: profile.privacy?.showEmail || false,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await api.put("/users/me", {
        name: form.name,
        bio: form.bio,
        avatar: form.avatar,
        cover: form.cover,
        privacy: {
          profileVisibility: form.profileVisibility,
          showEmail: form.showEmail,
        },
      });
      updateUser(res.data);
      setProfile((prev) => ({ ...prev, ...res.data }));
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="side-title">Profile & Privacy Settings</div>
      <form className="settings-form" onSubmit={handleSave}>
        <label>
          Display Name
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label>
          Bio
          <textarea
            rows={3}
            maxLength={200}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </label>
        <label>
          Avatar URL
          <input type="text" value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })} />
        </label>
        <label>
          Cover Image URL
          <input type="text" value={form.cover} onChange={(e) => setForm({ ...form, cover: e.target.value })} />
        </label>
        <label>
          Profile Visibility
          <select
            value={form.profileVisibility}
            onChange={(e) => setForm({ ...form, profileVisibility: e.target.value })}
          >
            <option value="public">🌍 Public — anyone can view</option>
            <option value="friends">👥 Friends only</option>
            <option value="private">🔒 Private — only me</option>
          </select>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.showEmail}
            onChange={(e) => setForm({ ...form, showEmail: e.target.checked })}
          />
          Show my email on profile
        </label>
        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </button>
        {saved && <span style={{ color: "#4c6ef5", fontSize: "0.85rem" }}>Saved!</span>}
      </form>
    </div>
  );
}
