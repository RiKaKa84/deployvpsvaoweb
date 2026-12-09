# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run start:dev        # Start with hot reload (default port 8000)
npm run start:debug      # Start with Node inspector attached

# Production
npm run build            # Compile TypeScript to dist/
npm run start:prod       # Run compiled dist/main.js

# Testing
npm run test             # Run unit tests (*.spec.ts in src/)
npm run test:watch       # Watch mode
npm run test:cov         # With coverage report
npm run test:e2e         # E2E tests (*.e2e-spec.ts in test/)
# Run a single test file:
npx jest src/modules/auth/auth.service.spec.ts

# Code quality
npm run lint             # ESLint with auto-fix
npm run format           # Prettier formatting
```

## Environment Setup

Copy `.env.example` to `.env` and fill in values. Required variables:
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` / `JWT_REFRESH_TOKEN_SECRET_KEY` — Token signing secrets
- `PORT` — Server port (default 8000)
- `USER_EMAIL` / `PASS_EMAIL` — SMTP credentials for mail module
- `AWS_S3_ACCESS_KEY` / `AWS_S3_SECRET_ACCESS_KEY` / `BUCKETS` — S3 file storage
- `CLIENT_ID` / `CLIENT_SECRET` — OAuth credentials
- `FE_URL` / `BE_URL` — CORS and redirect URLs

Swagger UI is available at `http://localhost:{PORT}/api/v1` once the server is running.

## Architecture

**DCOMM** is a social networking API built with **NestJS + MongoDB (Mongoose)**. It is split into 21 feature modules under [src/modules/](src/modules/), sharing utilities from [src/common/](src/common/).

### Module Structure

Every feature module follows this layout:
```
modules/<feature>/
  *.module.ts       — imports, providers, exports
  *.controller.ts   — HTTP route handlers
  *.service.ts      — business logic
  schemas/          — Mongoose schemas
  dtos/             — class-validator DTOs
  interfaces/       — TypeScript interfaces
  enums/ or constants/ — enumerations
```

### Key Modules

| Module | Responsibility |
|--------|---------------|
| `auth` | JWT login/signup, refresh tokens, OTP/forgot-password flow |
| `users` | Profiles, search, daily tasks, reporting |
| `post` | Normal and shared posts, feed, privacy, soft-delete |
| `conversation` | Private messaging, message files, message counts |
| `gateway` | Socket.io WebSocket gateway (general events) |
| `chat-gateway` | Chat-specific real-time events |
| `user-relationship` | Friend requests, friend/follow relationships |
| `notification` | Fan-out notifications via events |
| `upload-files` | Multipart upload → AWS S3 |
| `paypal` | Payment integration |
| `admin` | Admin-only operations |

### Authentication

- `JwtAuthGuard` (Passport) validates Bearer tokens on protected routes.
- `@UseGuards(JwtAuthGuard)` on controller methods; `@ApiBearerAuth()` for Swagger.
- Access tokens expire in `JWT_EXPIRES_IN` (default 1d); refresh tokens in `JWT_REFRESH_TOKEN_EXPIRES_IN` (default 30d).
- Refresh tokens are stored in the database (`refresh-tokens` collection).

### Real-Time (WebSocket)

- Custom `WsAdapter` wraps Socket.io and is registered in [src/main.ts](src/main.ts).
- `gateway` module tracks connected socket sessions (user → socket ID mapping).
- `chat-gateway` handles conversation room joins and message broadcasts.
- WebSocket events are also triggered by `@nestjs/event-emitter` events emitted from services (e.g., `EmitCommand.NOTIFICATION_SEND_NEW_NOTIFICATION`).

### Response Conventions

All HTTP responses use the `CommonReturn()` helper:
```typescript
{ data: T, status: 'success' | 'error', statusCode: HttpStatus, message?: string }
```

Paginated responses include: `totalDocs`, `totalPage`, `nextPage`, `prevPage`, `hasNextPage`, `hasPrevPage`. Use `paginating()` / `paginatingFind()` helpers from [src/common/](src/common/).

### Circular Dependencies

Several modules use `forwardRef()` to break circular imports (e.g., `Users ↔ Auth`, `Users ↔ Post`). When adding cross-module dependencies, check whether a `forwardRef()` wrapper is needed.

### File Uploads

Use `FilesInterceptor` + the `@ApiFiles()` custom decorator, then forward the buffer to the `UploadFilesService` which stores files in S3. The bucket name comes from `BUCKETS` env var.

### Mail

Email templates are Handlebars (`.hbs`) files watched as assets per `nest-cli.json`. Use `MailService` from the `mail` module; do not send email directly from other modules.
