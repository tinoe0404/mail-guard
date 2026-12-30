/** An API error with its HTTP status, so screens can react to 401, 403, 409, 422 and 423. */
export class ApiFailure extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiFailure";
    this.status = status;
    this.code = code;
  }
}

type Result<T> = { data?: T; error?: unknown; response?: Response };

/** Turns a generated SDK call into a value, or throws an ApiFailure. */
export async function unwrap<T>(call: Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await call;
  } catch {
    throw new ApiFailure(0, "network_error", "Cannot reach the server.");
  }
  const status = result.response?.status ?? 0;
  if (result.error !== undefined || (result.response && !result.response.ok)) {
    const body = result.error as { code?: string; message?: string } | undefined;
    throw new ApiFailure(
      status,
      body?.code ?? "error",
      body?.message ?? "Something went wrong.",
    );
  }
  return result.data as T;
}
