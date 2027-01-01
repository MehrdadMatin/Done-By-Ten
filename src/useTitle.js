import { useEffect } from "react";

const SITE_NAME = "Done by Ten";

function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    return () => {
      document.title = SITE_NAME;
    };
  }, [title]);
}

export default useTitle;
