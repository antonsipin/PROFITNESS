# PRO FITNESS

React + Vite + Tailwind CSS project.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm
- Move backend services and controllers to separate folders and files
- Create reusable frontend components
- Move all calculations into separate functions in a separate file with utilities

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

Tailwind emits utility classes in `@layer utilities`, and CSS outside any cascade layer overrides every layer regardless of specificity. Put global element styles, such as resets and defaults for `body`, headings, `button`, or `input`, inside `@layer base { ... }` so utility classes on those elements still apply. Tailwind's Preflight already applies `box-sizing: border-box`, removes default margins, and sets `font: inherit` on form controls, so do not repeat those rules.

## Text and Constants

- Keep user-facing text (headings, labels, button text, placeholders, errors, accessibility text, and captions) in the existing `src/text.constants.ts` / `src/errors.ts` constants. Add new strings there instead of writing them inline in React components.
- Reuse existing constants for domain labels and configuration values. Put shared static values (including display names, CSS style strings used by components, and asset mappings) in `src/constants.ts` rather than duplicating string literals across components.
- Avoid introducing inline string literals for UI content or shared configuration in JSX/TSX; reference the existing constant or add a named constant in the appropriate constants file.
- Move string values ​​to a separate constants file.
- Move string URLs to the .env file.
- Move string error values ​​to the errors file.


## Environment Configuration

- Keep authentication provider settings, credentials, and external service URLs in environment variables; do not hardcode them in application code.
- Add required variables and safe, non-secret examples to the relevant `.env.example` file. Never commit credentials or other secrets.
