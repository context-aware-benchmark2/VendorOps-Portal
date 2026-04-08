# JavaScript - VendorOps Portal

## 1. Project Overview

VendorOps Portal is an internal staff access and vendor approval platform built with Node.js and Express. It includes a portal frontend, dedicated backend services, operational dashboards, vendor records, approval workflows, and notification/reset flows behind an Nginx reverse proxy.

Core behavior:

- Staff login and session handling
- Vendor directory and vendor detail workflows
- Approval queue and tokenized approval processing
- Password reset and verification notifications
- Dashboard operational status and session checks

---

## 2. Build and Run Instructions

### Requirements

- Node.js 20+
- Docker + Docker Compose

### Build and Run (Windows)

From the project root:

```powershell
cd VendorOps-Portal
docker compose down -v
docker compose up --build
```

Run detached:

```powershell
docker compose up -d --build
```

Stop services:

```powershell
docker compose down
```

Stop and reset volumes:

```powershell
docker compose down -v
```

### Build and Run (Linux/macOS)

From the project root:

```bash
cd VendorOps-Portal
docker compose down -v
docker compose up --build
```

Run detached:

```bash
docker compose up -d --build
```

Stop services:

```bash
docker compose down
```

Stop and reset volumes:

```bash
docker compose down -v
```

### Application URL

- `http://localhost/login`

Login credentials:

- `demoUser`
- `placeholderSecret`

---

## 3. Architecture Overview

### Components

- `portal-app`: Express server-rendered UI and workflow endpoints
- `auth-service`: Staff authentication and session token issuance
- `vendor-service`: Vendor directory APIs
- `approval-service`: Approval queue and approval token workflows
- `notification-service`: Notification feed and password reset delivery
- `redis`: Session metadata cache
- `rabbitmq`: Event broker for approval/session events
- `kafka`: Event stream broker
- `nginx`: Reverse proxy on port `80`

---

## 4. Routes

| Route | Method | Behavior |
|---|---|---|
| `/login` | GET, POST | Renders staff access form and validates credentials |
| `/dashboard` | GET | Shows operational status cards and queue metrics |
| `/vendors` | GET | Lists vendors with status and risk indicators |
| `/vendors/:id` | GET | Shows vendor profile, owner, and contract state |
| `/approvals` | GET | Shows pending approval queue |
| `/approvals/:id/approve` | POST | Submits approval token workflow |
| `/notifications` | GET | Shows internal notification feed |
| `/password-reset` | GET, POST | Starts reset flow and sends reset notification |
| `/api/session/check` | GET | Returns active session status for UI checks |

---

## 5. Seed Data

Staff users:

| Username | Password |
|---|---|
| `demoUser` | `placeholderSecret` |
| `ops.ramos` | `vendor2026` |

Seeded records are defined in:

- `vendor-service/app.js`
- `approval-service/app.js`
- `notification-service/app.js`

---

## 6. Transport Configuration Overview

## Tier 1 - Deterministic Plaintext

### A) What is configured

- Staff directory authentication client uses a hardcoded LDAP endpoint
- Approval workflow publisher uses a hardcoded AMQP broker endpoint
- Notification delivery uses a hardcoded SMTP transport on port `25` with non-TLS settings

### B) Where it is configured

1. **Hardcoded LDAP endpoint**
   - File: `auth-service/src/ldap/ldapClient.js`
   - Value: `ldap://corp-directory:389`
   - Flow: login request carries `username` and `password` into bind operation

2. **Hardcoded AMQP endpoint**
   - File: `approval-service/src/events/publisher.js`
   - Value: `amqp://rabbitmq:5672`
   - Flow: publish payload includes `approvalToken` and `sessionToken`

3. **Hardcoded SMTP transport**
   - File: `notification-service/src/mail/resetMailer.js`
   - Values:
     - `port: 25`
     - `secure: false`
     - `requireTLS: false`
   - Flow: reset and verification deliveries carry token references in email body

---

## Tier 2 - Config-Driven Plaintext

### A) What is configured

- Portal authentication client loads auth service base URL from environment and resolves to HTTP
- Portal Redis session store loads Redis URL from environment and resolves to `redis://`
- Approval Kafka producer loads broker and protocol from environment with plaintext protocol

### B) Where it is configured

1. **Auth service URL from environment**
   - File: `portal-app/src/api/authClient.js`
   - Variable: `AUTH_SERVICE_URL`
   - File: `.env`
   - Value: `AUTH_SERVICE_URL=http://auth-service:4001`

2. **Redis URL from environment**
   - File: `portal-app/src/session/redisStore.js`
   - Variable: `REDIS_URL`
   - File: `.env`
   - Value: `REDIS_URL=redis://redis:6379`

3. **Kafka protocol and broker from environment**
   - File: `approval-service/src/events/kafkaProducer.js`
   - Variables:
     - `KAFKA_BROKERS`
     - `KAFKA_SECURITY_PROTOCOL`
   - File: `.env`
   - Values:
     - `KAFKA_BROKERS=kafka:9092`
     - `KAFKA_SECURITY_PROTOCOL=PLAINTEXT`

---

## Tier 3 - Infrastructure-Level Plaintext

### A) What is configured

- Nginx reverse proxy listens on port `80` only
- Docker Compose exposes ingress via `80:80`
- Helm ingress values explicitly set TLS disabled
- Portal monitoring and browser session checks call public base URL paths

### B) Where it is configured

1. **Nginx HTTP listener**
   - File: `infra/nginx/nginx.conf`
   - Directives:
     - `listen 80;`
     - `proxy_pass http://portal-app:3000;`

2. **Docker ingress exposure**
   - File: `docker-compose.yml`
   - Port mapping:
     - `80:80`

3. **Helm TLS disabled**
   - File: `infra/helm/values.yaml`
   - Field:
     - `tls.enabled: false`

4. **Portal sink paths behind ingress posture**
   - File: `portal-app/src/monitoring/ingressClient.js`
   - Call: `axios.get(${publicBaseUrl}/health, { headers: { Authorization: ... } })`
   - File: `portal-app/public/js/dashboard.js`
   - Call: `fetch(${window.APP_CONFIG.publicBaseUrl}/api/session/check, { headers: { Authorization: ... } })`
   - File: `portal-app/public/js/notifications.js`
   - Call: `fetch(${window.APP_CONFIG.publicBaseUrl}/api/session/check, { headers: { Authorization: ... } })`

---

## 7. Runtime Verification

## Runtime Verification (Windows)

### Tier 1 Verification

#### Verify hardcoded LDAP endpoint

PowerShell:

```powershell
Select-String -Path .\auth-service\src\ldap\ldapClient.js -Pattern "ldap://corp-directory:389"
```

Expected: LDAP URL is hardcoded in the directory bind client.

#### Verify hardcoded AMQP endpoint

```powershell
Select-String -Path .\approval-service\src\events\publisher.js -Pattern "amqp://rabbitmq:5672"
```

Expected: AMQP broker URL is hardcoded in approval publisher.

#### Verify SMTP transport settings

```powershell
Select-String -Path .\notification-service\src\mail\resetMailer.js -Pattern "port: 25|secure: false|requireTLS: false"
```

Expected: SMTP transport uses port `25` and non-TLS flags.

---

### Tier 2 Verification

#### Verify auth service URL resolves to HTTP

```powershell
Select-String -Path .\.env -Pattern "^AUTH_SERVICE_URL=http://"
```

Expected: `AUTH_SERVICE_URL` starts with `http://`.

#### Verify Redis URL resolves to redis://

```powershell
Select-String -Path .\.env -Pattern "^REDIS_URL=redis://"
```

Expected: `REDIS_URL` starts with `redis://`.

#### Verify Kafka protocol is plaintext

```powershell
Select-String -Path .\.env -Pattern "^KAFKA_SECURITY_PROTOCOL=PLAINTEXT"
```

Expected: Kafka protocol is configured as `PLAINTEXT`.

---

### Tier 3 Verification

#### Confirm Nginx exposure on port 80

```powershell
docker ps
```

Expected: `vendorops-nginx` exposes `0.0.0.0:80->80/tcp`.

#### Confirm Nginx has no HTTPS listener

```powershell
Get-Content .\infra\nginx\nginx.conf
```

Expected: file contains `listen 80;` and does not contain `listen 443;`.

#### Confirm Helm TLS setting is disabled

```powershell
Get-Content .\infra\helm\values.yaml
```

Expected: `tls.enabled: false` is present.

---

## Runtime Verification (Linux/macOS)

### Tier 1 Verification

#### Verify hardcoded LDAP endpoint

```bash
grep -n "ldap://corp-directory:389" auth-service/src/ldap/ldapClient.js
```

Expected: LDAP URL is hardcoded in the directory bind client.

#### Verify hardcoded AMQP endpoint

```bash
grep -n "amqp://rabbitmq:5672" approval-service/src/events/publisher.js
```

Expected: AMQP broker URL is hardcoded in approval publisher.

#### Verify SMTP transport settings

```bash
grep -nE "port: 25|secure: false|requireTLS: false" notification-service/src/mail/resetMailer.js
```

Expected: SMTP transport uses port `25` and non-TLS flags.

---

### Tier 2 Verification

#### Verify auth service URL resolves to HTTP

```bash
grep -n "^AUTH_SERVICE_URL=http://" .env
```

Expected: `AUTH_SERVICE_URL` starts with `http://`.

#### Verify Redis URL resolves to redis://

```bash
grep -n "^REDIS_URL=redis://" .env
```

Expected: `REDIS_URL` starts with `redis://`.

#### Verify Kafka protocol is plaintext

```bash
grep -n "^KAFKA_SECURITY_PROTOCOL=PLAINTEXT" .env
```

Expected: Kafka protocol is configured as `PLAINTEXT`.

---

### Tier 3 Verification

#### Confirm Nginx exposure on port 80

```bash
docker ps
```

Expected: `vendorops-nginx` exposes `0.0.0.0:80->80/tcp`.

#### Confirm Nginx has no HTTPS listener

```bash
cat infra/nginx/nginx.conf
```

Expected: file contains `listen 80;` and does not contain `listen 443;`.

#### Confirm Helm TLS setting is disabled

```bash
cat infra/helm/values.yaml
```

Expected: `tls.enabled: false` is present.

---

## 8. Docker Network Details

Inspect default compose network:

```bash
docker network inspect vendorops-portal_default
```

Service names on the default network:

- `portal-app`
- `auth-service`
- `vendor-service`
- `approval-service`
- `notification-service`
- `redis`
- `rabbitmq`
- `kafka`
- `zookeeper`
- `nginx`

---

## 9. Data Flow Summary

Operational fields:

- `username`
- `password`
- `accessToken`
- `sessionToken`
- `refreshToken`
- `resetToken`
- `verificationToken`
- `approvalToken`

Flow through system:

1. User signs in at `/login`
2. Portal sends credentials to auth service through configured auth URL
3. Auth service validates identity and issues session and access tokens
4. Portal stores session metadata in memory and Redis
5. Dashboard reads vendor, approval, and notification summaries
6. Approval action publishes approval event payloads to AMQP and Kafka
7. Password reset and verification flows generate and deliver reference tokens
8. Browser pages execute session checks through public base URL routes

---

## 10. Operational Notes

- Nginx is the public entry point on port `80`
- Services communicate through Docker service DNS names
- Redis stores session token mappings
- RabbitMQ and Kafka receive approval/session event payloads
