import { derived } from 'svelte/store';
import { authed, me } from '$lib/stores/auth';

// UI visibility only; server authorization must still protect admin operations.
export const adminAccess = derived([authed, me], ([$authed, $me]) =>
    $authed && $me?.is_admin === true
);
