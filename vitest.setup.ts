import { configure } from 'vitest-browser-react/pure';

// Strict Mode mounts, unmounts and remounts every component, which is the
// quickest way to catch animations that aren't cleaned up.
configure({ reactStrictMode: true });
