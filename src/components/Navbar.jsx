import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";

function Navbar() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const activeQuery =
    pathname === "/search" ? new URLSearchParams(search).get("query") || "" : "";
  const [searchQuery, setSearchQuery] = useState(activeQuery);

  // Keep the box in step with the URL, such as after using the back button.
  const [shownQuery, setShownQuery] = useState(activeQuery);
  if (activeQuery !== shownQuery) {
    setShownQuery(activeQuery);
    setSearchQuery(activeQuery);
  }

  const handleSearch = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      navigate(`/search?${new URLSearchParams({ query })}`);
    }
  };

  return (
    <nav>
      <div className="nav-links">
        <Link to="/" className="brand">
          Done by Ten
        </Link>
        <NavLink to="/tonight">Tonight</NavLink>
        <NavLink to="/play">Play</NavLink>
        <NavLink to="/my-films">My films</NavLink>
      </div>
      <search>
        <form onSubmit={handleSearch}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for a movie..."
            aria-label="Search for a movie"
          />
          <button type="submit">Search</button>
        </form>
      </search>
    </nav>
  );
}

export default Navbar;
