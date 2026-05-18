import type { NormalizedApiError } from "../api/errors";

export type MutationResult<T = void> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      error: NormalizedApiError;
    };