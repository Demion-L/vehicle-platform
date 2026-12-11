# Vehicle Platform

A microservices-based vehicle management platform: two NestJS services (users and vehicles) communicating over RabbitMQ and HTTP, PostgreSQL storage, and a Next.js frontend.

## Project Structure

```
vehicle-platform/
├── user-service/       # NestJS: user CRUD, publishes USER_CREATED events
├── vehicle-service/    # NestJS: vehicle CRUD, consumes user events
├── frontend/           # Next.js 14 + Tailwind UI
├── db/init.sql         # Creates usersdb and vehiclesdb on first Postgres boot
├── docker-compose.yml  # Postgres (5436) and Redis (6379)
└── Todo.md             # Planned Redis integration (not implemented yet)
```

## How It Works

- **user-service** stores users in `usersdb`. On user creation it publishes a `USER_CREATED` message to the RabbitMQ queue `user_events`.
- **vehicle-service** stores vehicles in `vehiclesdb`. It consumes `user_events` and creates a blank vehicle (`make`/`model` = `Unknown`) for each new user.
- When creating or updating a vehicle with a `user_id`, vehicle-service calls `GET {USER_SERVICE_URL}/users/:id` to check that the user exists (400 if not, 503 if user-service is unreachable).
- **frontend** talks to both services over HTTP.
- Both services use TypeORM with `synchronize: true`, so tables are created automatically (not suitable for production).

Both services must use the **same RabbitMQ broker**, since they exchange events through one queue.

## Default Ports

| Component | Port | Notes |
| --- | --- | --- |
| user-service | 4000 | |
| vehicle-service | 4001 | |
| frontend | 3000 | `next dev` default |
| PostgreSQL | 5436 | Docker, mapped to container 5432 |
| RabbitMQ | 5672 (AMQP), 15672 (management UI) | Docker |
| Redis | 6379 | Defined in compose, not used by the code yet |

## Prerequisites

- Node.js 18+ (the vehicle-service Dockerfile uses Node 20)
- Yarn
- Docker

## Getting Started

### 1. Infrastructure

```bash
# From the project root: Postgres (usersdb + vehiclesdb) and Redis
docker compose up -d postgres
# add "redis" only if you want it; nothing uses it yet

# RabbitMQ (single broker shared by both services)
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management
```

- Postgres container: `postgres_local2`, user `postgres`, password `password`, port `5436`.
- Databases `usersdb` and `vehiclesdb` are created only on the first boot of an empty data volume.

Check connectivity:

```bash
PGPASSWORD=password psql -h localhost -p 5436 -U postgres -l
```

> `vehicle-service/docker-compose.yml` defines a separate legacy Postgres (`postgres_vehicle`, port 5434). It is not needed with the root compose file.

### 2. User Service

```bash
cd user-service
yarn install
```

Create `user-service/.env`:

```env
PORT=4000
DB_HOST=localhost
DB_PORT=5436
DB_USER=postgres
DB_PASS=password
DB_NAME=usersdb
RABBITMQ_URL=amqp://localhost:5672
```

```bash
yarn start:dev
```

### 3. Vehicle Service

```bash
cd vehicle-service
yarn install
```

Create `vehicle-service/.env`:

```env
PORT=4001
DB_HOST=localhost
DB_PORT=5436
DB_USER=postgres
DB_PASS=password
DB_NAME=vehiclesdb
RABBITMQ_URL=amqp://localhost:5672
USER_SERVICE_URL=http://localhost:4000
```

```bash
yarn start:dev
```

### 4. Frontend

```bash
cd frontend
yarn install
yarn dev
```

Open `http://localhost:3000`. Pages: `/`, `/users`, `/users/new`, `/users/[id]`, `/vehicles`, `/vehicles/new`.

Copy `frontend/.env.example` to `frontend/.env.local` if it is missing and adjust the URLs:

```env
NEXT_PUBLIC_USER_SERVICE_URL=http://localhost:4000
NEXT_PUBLIC_VEHICLE_SERVICE_URL=http://localhost:4001
```

Without them the frontend falls back to these same values (`frontend/src/lib/api.ts`). Some pages read the variables directly, so keep `.env.local` in place; restart `yarn dev` after changing it.

## Environment Variables

### User Service

| Variable | Description | Default in code |
| --- | --- | --- |
| `PORT` | HTTP port | `4000` |
| `DB_HOST` | PostgreSQL host | none (required) |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | PostgreSQL username | none (required) |
| `DB_PASS` | PostgreSQL password | none (required) |
| `DB_NAME` | Database name | none (required) |
| `RABBITMQ_URL` | RabbitMQ connection URL | none (required) |

### Vehicle Service

| Variable | Description | Default in code |
| --- | --- | --- |
| `PORT` | HTTP port | `4001` |
| `DB_HOST` | PostgreSQL host | none (required) |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | PostgreSQL username | none (required) |
| `DB_PASS` | PostgreSQL password | none (required) |
| `DB_NAME` | Database name | none (required) |
| `RABBITMQ_URL` | RabbitMQ connection URL | `amqp://localhost` |
| `USER_SERVICE_URL` | Base URL of user-service | `http://localhost:4000` |

> The variable is `DB_PASS`, not `DB_PASSWORD`.

## API Endpoints

### User Service (`http://localhost:4000`)

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/users` | Create a user (`name`, `email`, `password`); emits `USER_CREATED` |
| `GET` | `/users` | List users |
| `GET` | `/users/:id` | Get a user |
| `PUT` | `/users/:id` | Update a user |
| `DELETE` | `/users/:id` | Delete a user |

### Vehicle Service (`http://localhost:4001`)

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/vehicles` | List vehicles |
| `GET` | `/vehicles/user/:userId` | List vehicles of a user |
| `GET` | `/vehicles/:id` | Get a vehicle |
| `POST` | `/vehicles` | Create a vehicle (`make`, `model`, `year`, `user_id`) |
| `PUT` | `/vehicles/:id` | Update a vehicle |
| `DELETE` | `/vehicles/:id` | Delete a vehicle |

## RabbitMQ

- Queue: `user_events` (durable)
- Message: `{ "type": "USER_CREATED", "data": { "id": number, ... } }`
- vehicle-service acks the message after creating a blank vehicle; on failure it requeues; unparseable messages are rejected without requeue.

## Building

```bash
cd user-service && yarn build
cd vehicle-service && yarn build
cd frontend && yarn build
```

`vehicle-service/Dockerfile` builds the service on `node:20-alpine`, exposes 4001 and runs `yarn start:dev`.

## Technology Stack

- **Backend**: NestJS (user-service v11, vehicle-service v10), TypeScript, TypeORM
- **Database**: PostgreSQL 16
- **Messaging**: RabbitMQ (`amqplib`; `@nestjs/microservices` in user-service)
- **Frontend**: Next.js 14, Tailwind CSS
- **Package manager**: Yarn

## Planned

Redis for sessions and caching is planned (see `Todo.md`). The Redis container exists in `docker-compose.yml`, but no service uses it yet.

## AWS Deployment (PostgreSQL)

- Use AWS RDS Postgres.
- Point both services to the same RDS endpoint.
- Use separate databases (`vehiclesdb` and `usersdb`) on the same instance.
- Keep the same variables; only `DB_HOST` (and credentials) change.

## License

MIT
