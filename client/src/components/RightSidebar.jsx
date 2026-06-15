import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import api from "../api";

export default function RightSidebar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);

  useEffect(() => {
    if (!user?._id) return;
    api.get(`/users/${user._id}`).then((res) => setFriends(res.data.friends || []));
  }, [user?._id, user?.friends?.length]);

  return (
    <aside className="right-col">
      <div className="card">
        <div className="side-title">Friends</div>
        {friends.length === 0 ? (
          <p className="empty-state" style={{ padding: "8px 0" }}>No friends yet</p>
        ) : (
          friends.map((f) => (
            <div className="friend-row" key={f._id} onClick={() => navigate(`/profile/${f._id}`)} style={{ cursor: "pointer" }}>
              <Avatar user={f} size="small" />
              <span className="name">{f.name}</span>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
