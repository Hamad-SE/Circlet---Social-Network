import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";

export default function LeftSidebar() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <aside className="left-col">
      <div className="card profile-mini" onClick={() => navigate(`/profile/${user?._id}`)} style={{ cursor: "pointer" }}>
        <Avatar user={user} />
        <div>
          <div className="name">{user?.name}</div>
          <div className="username">@{user?.username}</div>
        </div>
      </div>

      <div className="card">
        <div className="side-link" onClick={() => navigate("/")}>🏠 Home Feed</div>
        <div className="side-link" onClick={() => navigate(`/profile/${user?._id}`)}>👤 My Profile</div>
        <div className="side-link" onClick={() => navigate(`/profile/${user?._id}?tab=friends`)}>
          👥 Friends ({user?.friends?.length || 0})
        </div>
        <div className="side-link" onClick={() => navigate(`/profile/${user?._id}?tab=settings`)}>
          ⚙️ Privacy Settings
        </div>
      </div>
    </aside>
  );
}
