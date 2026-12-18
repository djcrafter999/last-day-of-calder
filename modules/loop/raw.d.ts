// Vite bundles `?raw` imports as text (the player guide).
declare module '*.md?raw' {
  const text: string;
  export default text;
}
