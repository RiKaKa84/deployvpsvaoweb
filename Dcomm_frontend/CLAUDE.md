# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn dev        # Start dev server (localhost:3000)
yarn build      # Build for production
yarn start      # Launch production server
yarn generate   # Generate static project
yarn lint       # Run ESLint
yarn lintfix    # Run ESLint with auto-fix
```

## Architecture

This is a **Nuxt 2 / Vue 2** social media/messaging web application (SSR disabled, SPA mode). The backend API URL is configured via `process.env.API_HOST`.

### API Layer

API calls use a **factory pattern** injected as `this.$api`:

- Each domain has its own service in [api/](api/) (auth, user, post, comment, conversation, friend, reaction, notification, upload, search, admin, token)
- `plugins/api.js` creates a single `$api` object with all factories, each receiving the axios instance
- Usage: `this.$api.post.createPost(data)`, `this.$api.user.getProfile(id)`

**Auth flow** (`plugins/axios.js`): Axios interceptors inject `Bearer <access_token>` from localStorage on every request. On 401, the interceptor calls the refresh token endpoint and retries automatically. Tokens are stored in `localStorage` as `access_token` and `refresh_token`.

### State Management (Vuex)

Module-based stores in [store/](store/):
- `index.js` — root state: `userInfo`, avatar/cover URLs, system info, follower modal visibility
- `post.js` — feeds list, post detail, share modal state, pagination
- `comment.js` — comments per post
- `conversation.js` — messaging threads and messages
- `notification.js` — notification list and unread count

### Real-time (Socket.io)

[socket/socketio.service.js](socket/socketio.service.js) wraps the Socket.io client. It connects to the API server with the user's auth token and handles live notifications and chat messages. The socket plugin in `plugins/socket.io.js` is currently commented out — socket initialization happens at component level via the service class.

### Routing & Middleware

Nuxt auto-routes from [pages/](pages/). Route guards in [middleware/](middleware/):
- `auth.js` — requires `access_token`, redirects to `/auth/login`
- `existToken.js` — redirects authenticated users away from auth pages
- `admin.js` — requires admin role
- `block.js` — enforces block list

### UI & Styling

- **Ant Design Vue 1.7.8** for form components, modals, and data display
- **Tailwind CSS 3.2.4** for layout and utility classes; custom colors defined in [tailwind.config.js](tailwind.config.js) (e.g., `primary`, `body`, `drak_chat`)
- Global styles in [assets/main.scss](assets/main.scss)
- Dark theme by default (`#131720` background, `#121212` header)

### Layouts

Six layouts in [layouts/](layouts/): `default` (authenticated with header + sidebar), `admin`, `conversation`, `setting`, `empty`, `error`.

### Constants & Utilities

- [constants/](constants/) — enums for `PostType`, `PostPrivacy`, `PostActionOn`, reaction types, conversation types
- [assets/filters.js](assets/filters.js) — global Vue filters (date formatting, text truncation, etc.)
- [assets/validators.js](assets/validators.js) — form validation helpers

### Web3

[components/Metamask/](components/Metamask/) handles wallet connectivity. Uses `web3.js 1.8.1` for blockchain interactions.
