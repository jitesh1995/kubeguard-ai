import { useSyncExternalStore } from "react";

// There is nothing to subscribe to: "am I on the client?" never changes after hydration.
const subscribe = () => () => {};

/**
 * Returns false during server rendering and the first hydration pass, true afterwards.
 *
 * Used to skip rendering charts (Recharts measures the DOM) on the server, which would
 * otherwise cause a hydration mismatch. useSyncExternalStore with separate client/server
 * snapshots is React's recommended replacement for the `useEffect(() => setMounted(true))`
 * pattern, which triggers an extra cascading render and is flagged by react-hooks lint rules.
 */
export function useHasMounted(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => true, // client snapshot
        () => false, // server snapshot
    );
}
