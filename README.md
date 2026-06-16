# CRM Webhook Contact Update System

Receives webhook events from a third-party CRM whenever a contact is updated, persists the contact to MySQL, records field-level audit logs, and queues an async notification via RabbitMQ.

## Prerequisites

- Node.js >= 18
- MySQL 8+
- RabbitMQ 3.x

## Setup

### 1. Install dependencies

```bash
cd crm-webhook
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your values:

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP server port | `3000` |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_NAME` | Database name | — |
| `DB_USER` | MySQL username | — |
| `DB_PASSWORD` | MySQL password | — |
| `RABBITMQ_URL` | RabbitMQ connection URL | `amqp://localhost` |
| `RABBITMQ_QUEUE` | Queue name | `contact.notifications` |

### 3. Create the MySQL database

```sql
CREATE DATABASE crm_webhook CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Sequelize will create/sync the tables automatically on first run.

### 4. Start the server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

On startup you should see:

```
MySQL connection established.
Database models synced.
RabbitMQ connection established.
[NotificationWorker] Listening on queue: contact.notifications
Server running on port 3000
```

## API

### `POST /webhook/contact-updated`

Receives a CRM contact update. All fields inside `contact` are optional — only fields present in the payload are compared and updated.

**Request body**

```json
{
  "user_contact_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "user-abc-123",
  "contact": {
    "name": "Jane Doe",
    "primary_email": "jane@example.com",
    "primary_mobile": "9876543210",
    "phones": { "secondary": "1234567890" },
    "emails": { "office": "jane.doe@company.com" },
    "addresses": { "office": "42 Market Street, Suite 5" },
    "permanent_address": "10 Elm Street, Springfield"
  }
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200 { status: "ok", message: "Contact updated successfully." }` | Changes detected, persisted, and notification queued |
| `200 { status: "ok", message: "No new data — contact is already up to date." }` | Payload contained no changes vs the current DB state |
| `400 { status: "error", details: [...] }` | Payload failed Joi validation |
| `500 { status: "error" }` | Database write failed |

### `GET /health`

Returns `{ "status": "ok" }`. Use for liveness checks.

## Example curl commands

**Create / update a contact**

```bash
curl -s -X POST http://localhost:3000/webhook/contact-updated \
  -H "Content-Type: application/json" \
  -d '{
    "user_contact_id": "550e8400-e29b-41d4-a716-446655440000",
    "user_id": "user-abc-123",
    "contact": {
      "name": "Jane Doe",
      "primary_mobile": "9876543210"
    }
  }' | jq
```

**Send the same payload again (triggers "no new data" response)**

```bash
curl -s -X POST http://localhost:3000/webhook/contact-updated \
  -H "Content-Type: application/json" \
  -d '{
    "user_contact_id": "550e8400-e29b-41d4-a716-446655440000",
    "user_id": "user-abc-123",
    "contact": {
      "name": "Jane Doe",
      "primary_mobile": "9876543210"
    }
  }' | jq
```

**Send an invalid payload (triggers 400)**

```bash
curl -s -X POST http://localhost:3000/webhook/contact-updated \
  -H "Content-Type: application/json" \
  -d '{ "user_id": "user-abc-123" }' | jq
```

## Architecture

```
CRM  →  POST /webhook/contact-updated
          │
          ├─ validatePayload (Joi)        400 on invalid
          │
          ├─ contactService.upsertContact()
          │    ├─ Find or build UserContact record
          │    ├─ Diff incoming fields vs DB
          │    ├─ No changes? → 200 "No new data"  (stop)
          │    └─ Sequelize transaction:
          │         ├─ Save updated contact
          │         └─ Bulk-insert audit_logs (one row/changed field)
          │
          ├─ notificationService.publish() → RabbitMQ queue
          │
          └─ 200 "Contact updated"

RabbitMQ queue  →  notificationWorker  →  console.log (extend to email/SMS)
```

## Database Tables

### `user_contacts`
Stores the canonical contact record for each CRM contact.

### `audit_logs`
One row per changed field per update. Query example:

```sql
SELECT * FROM audit_logs
WHERE table_id = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY updated_at DESC;
```
