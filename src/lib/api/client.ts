import { token } from "$lib/stores/auth";
import { API_BASE } from "$lib/env/public";

let tokenValue: string | null = null;
export class ApiError extends Error {
    constructor(message: string, public status: number) { super(message); }
}
token.subscribe((v) => (tokenValue = v));

type ApiOptions = Omit<RequestInit, "headers"> & {
    headers?: Record<string, string>;
};

export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
    if (!API_BASE) {
        throw new Error("PUBLIC_API_BASE is not defined");
    }

    const url = new URL(path, API_BASE).toString();

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(opts.headers ?? {})
    };

    if (tokenValue) {
        headers["Authorization"] = `Bearer ${tokenValue}`;
    }

    if (typeof window !== "undefined") {
        const initData = window.Telegram?.WebApp?.initData;
        if (initData) headers["X-Tg-Init-Data"] = initData;
    }
    // Bound reads (including body download), but do not change mutation semantics
    // or retry financial operations when their outcome is unknown.
    const isRead = ['GET', 'HEAD'].includes((opts.method ?? 'GET').toUpperCase());
    const controller = isRead ? new AbortController() : null;
    const forwardAbort = () => controller?.abort(opts.signal?.reason);
    if (opts.signal?.aborted) forwardAbort();
    else opts.signal?.addEventListener('abort', forwardAbort, { once: true });
    let timedOut = false;
    const timeout = controller ? setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, 15000) : null;
    try {
        const res = await fetch(url, {
            ...opts,
            signal: controller?.signal ?? opts.signal,
            headers,
            credentials: "include",
        });

        const text = await res.text();
        let data: any = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch {
            data = text;
        }

        if (!res.ok) {
            const msg =
                typeof data === "string"
                    ? data
                    : data?.error ?? data?.message ?? `HTTP ${res.status}`;
            throw new ApiError(msg, res.status);
        }

        return data as T;
    } catch (error) {
        if (timedOut) throw new Error('Время ожидания данных истекло. Попробуйте обновить.');
        throw error;
    } finally {
        if (timeout !== null) clearTimeout(timeout);
        opts.signal?.removeEventListener('abort', forwardAbort);
    }
}
