import { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext";
import TopNav from "../components/TopNav";
import LeftSidebar from "../components/LeftSidebar";
import RightSidebar from "../components/RightSidebar";
import PostComposer from "../components/PostComposer";
import PostCard from "../components/PostCard";
import api from "../api";

export default function Home() {
  const socket = useSocket();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/posts")
      .then((res) => setPosts(res.data))
      .catch(() => setError("Could not load feed. Is the API server running?"))
      .finally(() => setLoading(false));
  }, []);

  // Real-time new posts and updates
  useEffect(() => {
    if (!socket) return;

    const onNewPost = (post) => {
      setPosts((prev) => {
        if (prev.some((p) => p._id === post._id)) return prev;
        return [post, ...prev];
      });
    };

    const onPostUpdated = (post) => {
      setPosts((prev) => prev.map((p) => (p._id === post._id ? post : p)));
    };

    socket.on("newPost", onNewPost);
    socket.on("postUpdated", onPostUpdated);

    return () => {
      socket.off("newPost", onNewPost);
      socket.off("postUpdated", onPostUpdated);
    };
  }, [socket]);

  const handlePostCreated = (post) => {
    setPosts((prev) => [post, ...prev]);
  };

  const handleUpdate = (updated) => {
    setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
  };

  const handleDelete = (id) => {
    setPosts((prev) => prev.filter((p) => p._id !== id));
  };

  return (
    <>
      <TopNav />
      <div className="layout">
        <LeftSidebar />

        <main className="feed">
          <PostComposer onPostCreated={handlePostCreated} />

          {error && <div className="error-banner">{error}</div>}

          {loading ? (
            <p className="loading-state">Loading feed…</p>
          ) : posts.length === 0 ? (
            <p className="empty-state">No posts yet. Be the first to share something!</p>
          ) : (
            posts.map((post) => (
              <PostCard key={post._id} post={post} onUpdate={handleUpdate} onDelete={handleDelete} />
            ))
          )}
        </main>

        <RightSidebar />
      </div>
    </>
  );
}
