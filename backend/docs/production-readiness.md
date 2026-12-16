# Production readiness and deployment

## Runtime shape

- PostgreSQL is planned as a managed Supabase database. Set `DATABASE_URL` to its pooled or direct connection URL with TLS enabled as appropriate for the migration/client workload.
- Redis, Silo, the API, the FFmpeg media worker, and the notification email worker run as separate Compose services on one private server.
- `docker-compose.yml` keeps Redis and Silo as the default local services. The `app` profile adds the API and workers. The API port binds to loopback so a same-host reverse proxy can terminate HTTPS.
- Keep Redis, Silo's S3 API, and the Silo console off public interfaces. Restrict server firewall access and use internal Docker networking.

## First deployment sequence

1. Provision the server, DNS name, HTTPS reverse proxy/certificate, and firewall rules. Permit public traffic only to the reverse proxy and required administration channel.
2. Create production credentials for Google OAuth, the SMTP provider, Silo, and `AUTH_ACCESS_TOKEN_SECRET`. Set the Google callback URL and frontend callback URL to the production domains. Store `.env` with owner-only permissions and outside source control.
3. Set the production Supabase `DATABASE_URL`, narrow `CORS_ORIGINS`, production Silo endpoint/bucket/keys, `REDIS_URL` as `redis://redis:6379` for Compose, SMTP settings, and `AUTH_COOKIE_SAME_SITE=none` when the frontend/API are cross-site. Use HTTPS for all public callbacks and cookie traffic.
4. Start and verify Redis/Silo; initialize the private Silo bucket and production CORS origins.
5. From a protected deployment runner with the production environment loaded, install the locked dependencies and apply reviewed migrations with `npm run db:migrate`. Do this once before deploying app containers; do not run migrations from every API replica.
6. Build and start the application profile with `docker compose --profile app up -d --build`. Check `GET /health` and `GET /ready`; the latter should return `200` with all dependencies `ready`.
7. Have the chosen administrator sign in with Google, then run the documented `admin:promote` command from a trusted environment.
8. Verify sign-in, project submission, review, media processing, notification delivery, and restore procedures before inviting users.

## Operations

- `/health` is liveness only. `/ready` checks PostgreSQL, Redis, and the configured Silo bucket and returns `503` when a dependency is missing or unavailable.
- Compose restarts API and workers after process failure. Pino logs go to stdout/stderr; collect them centrally and alert on repeated worker failures, readiness failures, and disk pressure.
- Keep Silo and Redis data volumes on persistent storage. Monitor free disk space, media queue depth, failed email outbox rows, and Silo capacity.
- Run production migrations as a reviewed, serialized deployment step. Do not edit an applied migration.
- Keep the first administrator promotion command and database credentials restricted to trusted operators. The promotion itself is auditable.

## Backup and recovery decision required before production

The project guide explicitly defers backup infrastructure. No backup jobs or cloud resources are configured by this implementation. Before deployment, choose and document:

- Supabase database backup/PITR plan, retention, recovery point objective, and recovery time objective.
- Off-server encrypted copies or snapshots for the Silo data volume and its credentials/configuration. Redis can be rebuilt for queued work only if the email outbox and media states in PostgreSQL are reconciled after restore.
- Who can access backups, how long they are retained, and when a restore drill will run.

Do not treat Docker volumes, Redis AOF, or a database provider's default retention as a verified recovery plan. Configure backup automation only after the storage location, access policy, retention, and recovery targets are approved.

## Deployment values still needed

- Production domain(s), reverse proxy/TLS provider, and frontend origin.
- Production SMTP provider credentials and sender domain verification.
- Production Silo location, bucket, network access, and storage capacity.
- Final video size/duration limits and media retention policy.
- Database and Silo backup retention/RPO/RTO decisions.
