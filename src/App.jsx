import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router";
import Navbar from "./components/Navbar";
import Home from "./components/Home";
import SearchResults from "./components/SearchResults";
import MovieDetail from "./components/MovieDetail";
import Tonight from "./components/Tonight";
import tmdbLogo from "./assets/tmdb.svg";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  // Changing a filter on the Tonight page shouldn't move the page.
  const page = pathname === "/tonight" ? pathname : pathname + search;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  return null;
}

function NotFound() {
  return (
    <div className="status">
      <h1>Page not found</h1>
      <Link to="/">Back to all movies</Link>
    </div>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tonight" element={<Tonight />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/movie/:id" element={<MovieDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer>
        <a href="https://www.themoviedb.org/">
          <img src={tmdbLogo} alt="TMDB" />
        </a>
        <p>
          This website uses TMDB and the TMDB APIs but is not endorsed,
          certified, or otherwise approved by TMDB.
        </p>
      </footer>
    </Router>
  );
}

export default App;
