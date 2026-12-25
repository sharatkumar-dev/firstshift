import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/lib/shared/types";

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(
    status: number,
    code: string,
    message: string,
    retryable = false
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export function jsonError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          retryable: err.retryable,
        },
      },
      {
        status: err.status,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  console.error(
    "[FirstShift API Error]",
    err instanceof Error ? err.name : "UnknownError"
  );

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
        retryable: true,
      },
    },
    {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export function noStoreJson<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
