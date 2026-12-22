# Aurora Middleware (API gateway)

The middleware is the single entry point for the Aurora backend APIs. Every request
from the web apps and from other services passes through it. For each request it:

1. Checks whether the path is a **public** route. If not, it requires a `tenantid`
   header and a valid Keycloak access token (`Authorization: Bearer <token>`).
2. Checks the `academicyearid` header on the cohort and cohort-member routes that need it.
3. Checks that the path **and HTTP method** are on the allow-list
   (`src/common/middleware/apiConfig.ts`). Anything else gets `403 API_WHITELIST: URL not whitelisted`.
4. Forwards the request to the right service, chosen by the path prefix, and returns
   the service's response unchanged.

The middleware has no database tables of its own and keeps no business data.

## Request flow

```
Web apps / services
        |
        v
  Middleware (this service, port 4000)
        |-- /user/...                      -> USER_SERVICE
        |-- /event-service/...             -> EVENT_SERVICE
        |-- /notification..., /queue       -> NOTIFICATION_SERVICE
        |-- /api/v1/attendance/...         -> ATTENDANCE_SERVICE
        |-- /v1/tracking/...               -> TRACKING_SERVICE
        |-- /todo/...                      -> TODO_SERVICE
        |-- /prathamservice/v1/...         -> PRATHAM_SERVICE (cron jobs, course-planner upload)
        |-- /api|action/question..., /action/assessment -> ASSESSMENT_SERVICE (Sunbird)
        |-- /api/content, /action/content|asset|license|collection,
        |   /collection, /api/course, /api/channel      -> CONTENT_SERVICE (Sunbird)
        |-- /api/framework, /action|api/object          -> TAXONOMY_SERVICE (Sunbird)
        '-- /action/composite                           -> SEARCH_SERVICE (Sunbird)
```

The path is forwarded as it is, unless the route has a redirect in `apiConfig.ts`
(for example `/action/composite/v3/search` is forwarded as `/v3/search`).

On non-GET requests that carry a token, the middleware adds `?userId=<token sub>` to
the forwarded URL. It also forwards the `tenantid`, `academicyearid`, `authorization`,
`x-channel-id` and `x-signature` headers and the client IP (`x-forwarded-for`, `x-real-ip`).

### Where the interface service fits

The web apps also call `/interface/v1/...` paths. Those go to the **interface service**
(`aurora-interface-service`), not to this repo:

- `/interface/v1/<sunbird path>` is handled by the `shiksha-cms` router package, which
  removes the `/interface/v1` prefix and forwards to its `CMS_SERVICE_BASE_URL`.
- Survey, project and observation routes go to the ELEVATE packages.

`src/constant/routeConfig.js` in this repo is a copy of the interface route list for
`shiksha-cms`. The middleware does not load it.

## Public and protected routes

Public routes (no token, no tenant header) are listed in `publicAPI` in
`src/common/middleware/apiConfig.ts`. They include login, sign-up, OTP and password
reset, tenant read and search, form read, field options read, Sunbird content and
question reads, composite search, and the `/prathamservice/v1/cronjob*` routes.

Every other route needs a valid token and a `tenantid` header. Routes that change
data (tenant create/update, form update, field option delete and similar) are
protected.

Request bodies and queries are logged with passwords, OTPs and tokens masked.

## Setup

Requirements: Node.js 22, a reachable PostgreSQL user-service database, and the
Keycloak realm public key.

```bash
npm ci
cp .env.example .env     # then fill in the values
npm run build
npm run start:prod       # or: npm run start:dev
```

Settings (see `.env.example` for all of them):

- `port`: listening port, default 4000.
- `CORS_ORIGIN_LIST`: comma-separated allowed origins (full URLs), or `*`.
- `JWT_SECRET`: Keycloak realm public key (PEM). Literal `\n` line breaks are accepted.
- `POSTGRES_*`: the user-service database. The middleware needs a connection at
  start-up but creates no tables and writes nothing.
- `*_SERVICE`: the base URL of each downstream service, without a trailing slash.

There is no migration or `db:setup` for this service.

Logs are written to `logs/combined.log` and `logs/error.log`.

## Adding a route

1. Add the path and allowed methods to `apiList` in `src/common/middleware/apiConfig.ts`.
   Use `:name` for path parameters.
2. If it must work without a token, also add it to `publicAPI`.
3. If the prefix is new, map it to a service in `getMicroserviceUrl`
   (`src/common/middleware/middleware.service.ts`) and add the setting to `.env.example`.

## API collection

`postman/` contains a Postman collection with sample requests through the gateway.
Import it, set `gateway_url`, run **Login** first, then the other requests.
