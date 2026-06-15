import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../api";
import Avatar from "./Avatar";

function timeAgo(date) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function TopNav() {
  const { user, logout, updateUser } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [requestUsers, setRequestUsers] = useState([]);

  const searchRef = useRef(null);

  // Fetch notifications
  useEffect(() => {
    api.get("/notifications").then((res) => setNotifications(res.data)).catch(() => {});
  }, []);

  // Fetch friend request user details
  useEffect(() => {
    if (!user?.friendRequests?.length) {
      setRequestUsers([]);
      return;
    }
    Promise.all(user.friendRequests.map((id) => api.get(`/users/${id}`)))
      .then((res) => setRequestUsers(res.map((r) => r.data)))
      .catch(() => setRequestUsers([]));
  }, [user?.friendRequests]);

  // Real-time notifications
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      if (notif.type === "friend_request" || notif.type === "friend_accept") {
        api.get("/auth/me").then((res) => updateUser(res.data)).catch(() => {});
      }
    };
    socket.on("notification", handler);
    return () => socket.off("notification", handler);
  }, [socket]);

  // Debounced user search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      api.get(`/users/search?q=${encodeURIComponent(query)}`).then((res) => setResults(res.data));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNotifClick = async () => {
    setShowNotifs((s) => !s);
    setShowRequests(false);
    if (!showNotifs && unreadCount > 0) {
      await api.put("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const acceptRequest = async (id) => {
    await api.post(`/users/${id}/friend-accept`);
    const me = await api.get("/auth/me");
    updateUser(me.data);
  };

  const declineRequest = async (id) => {
    await api.delete(`/users/${id}/friend`);
    const me = await api.get("/auth/me");
    updateUser(me.data);
  };

  const goToProfile = (id) => {
    setShowSearch(false);
    setQuery("");
    setResults([]);
    navigate(`/profile/${id}`);
  };

  return (
    <header className="topnav">
      <div className="brand" onClick={() => navigate("/")} style={{ cursor: "pointer" }}>
        ◍ Circlet
      </div>

      <div className="search-box" style={{ position: "relative" }} ref={searchRef}>
        <input
          type="text"
          placeholder="Search people…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowSearch(true);
          }}
          onFocus={() => setShowSearch(true)}
        />
        {showSearch && results.length > 0 && (
          <div className="dropdown-panel">
            {results.map((u) => (
              <div className="dropdown-item" key={u._id} onClick={() => goToProfile(u._id)}>
                <Avatar user={u} size="small" />
                <div className="item-text">
                  <strong>{u.name}</strong>
                  <div className="item-time">@{u.username}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="topnav-actions">
        <button
          className="nav-icon-btn"
          onClick={() => {
            setShowRequests((s) => !s);
            setShowNotifs(false);
          }}
          aria-label="Friend requests"
        >
          👥
          {requestUsers.length > 0 && <span className="badge">{requestUsers.length}</span>}
        </button>

        {showRequests && (
          <div className="dropdown-panel">
            <div className="dropdown-header">Friend Requests</div>
            {requestUsers.length === 0 ? (
              <div className="dropdown-empty">No pending requests</div>
            ) : (
              requestUsers.map((u) => (
                <div className="dropdown-item" key={u._id}>
                  <Avatar user={u} size="small" />
                  <div className="item-text">
                    <strong>{u.name}</strong> wants to be friends
                    <div className="request-actions">
                      <button className="mini-btn accept" onClick={() => acceptRequest(u._id)}>
                        Accept
                      </button>
                      <button className="mini-btn decline" onClick={() => declineRequest(u._id)}>
                        Decline
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <button className="nav-icon-btn" onClick={handleNotifClick} aria-label="Notifications">
          🔔
          {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
        </button>

        {showNotifs && (
          <div className="dropdown-panel">
            <div className="dropdown-header">Notifications</div>
            {notifications.length === 0 ? (
              <div className="dropdown-empty">No notifications yet</div>
            ) : (
              notifications.map((n) => (
                <div className={`dropdown-item ${!n.read ? "unread" : ""}`} key={n._id}>
                  <Avatar user={n.sender} size="small" />
                  <div className="item-text">
                    {n.message}
                    <div className="item-time">{timeAgo(n.createdAt)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <div onClick={() => navigate(`/profile/${user?._id}`)} style={{ cursor: "pointer" }}>
          <Avatar user={user} />
        </div>

        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </div>
    </header>
  );
}
