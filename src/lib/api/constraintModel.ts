// Mirrors the server's positive safety-cap semantics. Zero means no user limit.
export function effectiveCap(requested: number | undefined, cap: number): number | undefined {
    if (requested === undefined || !Number.isFinite(requested)) return undefined;
    return cap > 0 && (requested <= 0 || requested > cap) ? cap : requested;
}
