export default function Avatar({ user, size = "" }) {
  const initials = user?.name
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  return (
    <div className={`avatar ${size}`}>
      {user?.avatar ? <img src={user.avatar} alt={user.name} /> : initials}
    </div>
  );
}
