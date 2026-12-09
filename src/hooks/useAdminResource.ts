"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ApiFailure, ApiResult } from "@/services/apiClient";

interface ResourceState<R> {
  data: R | null;
  error: ApiFailure | null;
  request: object | null;
}

export function useAdminResource<T extends object, R>(
  load: (signal: AbortSignal) => Promise<ApiResult<T>>,
  select: (result: T) => R,
) {
  const [version, setVersion] = useState(0);
  const request = useMemo(() => ({ load, version }), [load, version]);
  const [state, setState] = useState<ResourceState<R>>({ data: null, error: null, request: null });

  useEffect(() => {
    const controller = new AbortController();

    request.load(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setState((current) =>
        result.ok
          ? { data: select(result), error: null, request }
          : { data: current.data, error: result, request },
      );
    });

    return () => controller.abort();
  }, [request, select]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater: (current: R | null) => R | null) => setState((s) => ({ ...s, data: updater(s.data) })),
    [],
  );

  return { data: state.data, error: state.error, loading: state.request !== request, reload, setData };
}
