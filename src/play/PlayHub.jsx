import { Link } from "react-router";
import useTitle from "../lib/useTitle";
import { dailyStats, dailyStore, puzzleNumber } from "./daily";

function PlayHub() {
  const { results } = dailyStore.use();
  const today = puzzleNumber();
  const { streak } = dailyStats(results, today);
  const done = today in results;
  useTitle("Play");

  return (
    <div className="page">
      <h1 className="search-title">Play</h1>
      <ul className="games">
        <li>
          <Link to="/play/daily">
            <h2>Guess the film</h2>
            <p>
              A new pixelated still every day. Six guesses, and it sharpens each
              time you miss.
            </p>
            <p className="game-note">
              {done ? "Done for today" : `Puzzle #${today} is ready`}
              {streak > 0 && `, streak ${streak}`}
            </p>
          </Link>
        </li>
        <li>
          <Link to="/play/connect">
            <h2>Six degrees</h2>
            <p>
              Get from one film to another through the actors they share. Most
              pairs need only two.
            </p>
          </Link>
        </li>
        <li>
          <Link to="/play/showdown">
            <h2>Showdown</h2>
            <p>
              For when nobody can choose. Films go head to head until you have
              tonight's winner.
            </p>
          </Link>
        </li>
      </ul>
    </div>
  );
}

export default PlayHub;
