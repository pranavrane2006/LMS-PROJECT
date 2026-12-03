import { useCallback, useEffect, useState } from "react";

/** Runs an async loader on mount and on reload(). Pass a stable function. */
export default function useLoad(loader) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    loader().then(
      (data) => active && setState({ data, error: null, loading: false }),
      (error) =>
        active && setState({ data: null, error: error.message, loading: false })
    );
    return () => {
      active = false;
    };
  }, [loader, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
