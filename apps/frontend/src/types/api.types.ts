
export interface ApiResponse<T = unknown> {
    meta?: { page: number; limit: number; total: number; totalPages: number };
    success: boolean;
    message: string;
    data: T;
}

export interface ApiErrorResponse {
    success: false;
    message: string | string[];
}

export interface ApiFetchOptions {
    path: string;
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    authenticated?: boolean;
    signal?: AbortSignal;
    retryOnUnauthorized?: boolean;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}
