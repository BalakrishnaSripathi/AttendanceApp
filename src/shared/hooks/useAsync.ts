import { useCallback, useEffect, useRef, useState } from 'react';

type AsyncState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

export function useAsync<T>(loader: () => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    let active = true;
    loaderRef
      .current()
      .then((result) => {
        if (active) {
          setState({ data: result, loading: false, error: null });
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: reason instanceof Error ? reason.message : 'Something went wrong',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true, error: null }));
    setReloadKey((current) => current + 1);
  }, []);

  return { data: state.data, loading: state.loading, error: state.error, reload };
}
