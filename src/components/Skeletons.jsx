const times = (count, render) => Array.from({ length: count }, (_, i) => render(i));

const Announce = () => (
  <span className="visually-hidden" role="status">
    Loading
  </span>
);

// Goes inside an existing .movie-grid.
function PosterSkeletons({ count = 12 }) {
  return (
    <>
      <Announce />
      {times(count, (i) => (
        <div key={i} className="movie-card" aria-hidden="true">
          <div className="poster skeleton" />
          <div className="skeleton line" />
        </div>
      ))}
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="page">
      <div className="skeleton heading" />
      <div className="movie-grid">
        <PosterSkeletons />
      </div>
    </div>
  );
}

function RowSkeletons() {
  return times(3, (i) => (
    <div key={i} className="movie-row">
      <div className="row-header">
        <div className="skeleton heading" />
      </div>
      <div className="row-track">
        <PosterSkeletons count={10} />
      </div>
    </div>
  ));
}

function DetailSkeleton() {
  return (
    <div className="detail">
      <div className="page detail-content">
        <div className="poster skeleton" />
        <div>
          <Announce />
          <div className="skeleton heading" />
          {times(5, (i) => (
            <div key={i} className="skeleton line" />
          ))}
        </div>
      </div>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="board">
      <div className="still skeleton" />
      <div>
        <Announce />
        <div className="skeleton line" />
        <div className="skeleton line" />
      </div>
    </div>
  );
}

function OptionSkeletons() {
  return (
    <div className="options">
      <Announce />
      {times(9, (i) => (
        <div key={i} className="skeleton option" />
      ))}
    </div>
  );
}

export {
  BoardSkeleton,
  DetailSkeleton,
  GridSkeleton,
  OptionSkeletons,
  PosterSkeletons,
  RowSkeletons,
};
