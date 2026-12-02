# MediRendez-vous 🩺

### Medical Appointment Management System

MediRendez-vous is a full-stack web application designed to simplify medical appointment management by connecting patients, doctors and administrators through a centralized platform.

The system provides appointment booking, availability management, appointment scheduling and user administration through a modern web interface backed by a REST API and a relational database.

This project is developed as part of an academic practical assignment at **INSAT**, following the SCRUM methodology.

---

## 🎯 Project Goal

Develop a complete, functional medical appointment management platform that allows:

- Patients to search for doctors and available appointment slots.
- Patients to book, consult and cancel appointments.
- Doctors to manage their consultation availability.
- Doctors to view and organize their appointment schedules.
- The system to generate appointment-related notifications.
- Administrators to manage users and reference data.

The application aims to provide a simple, reliable and secure experience for all three main actors.

---

## 👥 Actors and Roles

| Actor | Responsibilities |
|---|---|
| Patient | Search doctors, view availability, book and cancel appointments. |
| Médecin | Manage availability, view appointments and consult planning. |
| Administrateur | Manage accounts, roles and reference data. |
| Notification Service | Handle appointment confirmation and cancellation notifications. |

Access to application features must be controlled according to the authenticated user's role.

---

## 🏗️ System Architecture

MediRendez-vous follows a layered client-server architecture.

```text
                  USERS
       Patient / Médecin / Admin
                    |
                    v
          FRONTEND — ANGULAR
       Components / Pages / Services
                    |
               HTTP / REST
                    |
                    v
           BACKEND — NESTJS
                    |
          ---------------------
          |         |         |
       Auth     Business   Notification
       Module   Services    Service
          |         |
          |    Controllers
          |         |
          |      DTOs
          |         |
          |     TypeORM
          |         |
          --------- |
                    v
               MYSQL DB
```

### Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Angular | User interface and client-side logic |
| Language | TypeScript | Application development |
| Backend | NestJS | REST API and business logic |
| ORM | TypeORM | Database access and entity management |
| Database | MySQL | Relational data persistence |
| Authentication | JWT | User authentication and authorization |
| API Documentation | Swagger / OpenAPI | API documentation |
| Testing | Vitest / Supertest | Unit and integration testing |
| Version Control | Git / GitHub | Source code management |
| Project Management | Jira | SCRUM organization and tracking |

---

## 🧩 Functional Modules

### 1. Authentication and User Management

- Email/password login and logout.
- Password hashing.
- 15-minute JWT access tokens and authenticated profile lookup.
- Backend role checks and role-protected dashboard routes.
- Patient, doctor and administrator accounts.
- Request validation and generic invalid-credential responses.

### 2. Patient Management

- Search for doctors.
- Filter by medical specialty.
- Consult available appointment slots.
- Book an appointment.
- View personal appointments.
- Cancel an appointment according to business rules.

### 3. Doctor Management

- Doctor profile management.
- Create availability slots.
- Update availability slots.
- Delete available slots when permitted.
- View appointment schedules.
- Consult patient and appointment information according to permissions.

### 4. Appointment Management

- Appointment creation.
- Appointment confirmation.
- Appointment cancellation.
- Appointment status management.
- Availability verification.
- Prevention of duplicate bookings.
- Appointment history.

### 5. Notification Management

- Booking confirmation notifications.
- Cancellation notifications.
- Notification status tracking.
- Error handling for failed notification delivery.

For the initial prototype, notification delivery may be simulated or implemented using a local development mail service.

### 6. Administration

- Manage user accounts.
- Assign and manage roles.
- Manage reference data.
- Consult system information.

---

## 🗄️ Database Design

**Database Management System: MySQL**

TypeORM will be used to map application entities to relational database tables.

### Main Entities

| Entity | Description |
|---|---|
| User | Common account information and authentication data |
| Patient | Patient-specific information |
| Doctor | Doctor profile and specialty |
| Availability | Doctor's available appointment slots |
| Appointment | Patient-doctor appointment records |
| Notification | Notification records and delivery status |

### Main Relationships

- A User has one associated Patient or Doctor profile, depending on their role.
- A Doctor can define multiple Availability slots.
- A Patient can have multiple Appointments.
- A Doctor can receive multiple Appointments.
- An Appointment references one Patient and one Doctor.
- Notifications are associated with relevant appointment events and recipients.

### Database Requirements

- Primary keys and foreign keys.
- Appropriate unique constraints.
- Referential integrity.
- Indexed fields for frequently queried data.
- Secure password storage using password hashing.
- Transactions for appointment booking.
- Protection against concurrent booking conflicts.

The database schema must be implemented through TypeORM entities and migrations rather than relying exclusively on manual database creation.

---

## 📋 Main Use Cases

| ID | Use Case | Primary Actor |
|---|---|---|
| UC1 | Consult available appointments | Patient |
| UC2 | Book an appointment | Patient |
| UC3 | Cancel an appointment | Patient |
| UC4 | Manage availability | Médecin |
| UC5 | Consult appointment planning | Médecin |
| UC6 | Send notifications | System / External Service |

---

## 🔐 Security Requirements

Security is an important part of the application.

The implementation should include:

- Password hashing using an appropriate password-hashing algorithm.
- JWT authentication.
- Role-based authorization.
- Backend validation of all incoming data.
- Protection against SQL injection through parameterized ORM operations.
- Secure handling of environment variables.
- CORS configuration.
- Appropriate HTTP security headers.
- Prevention of unauthorized access to patient and doctor information.
- Protection against duplicate and conflicting reservations.
- No hardcoded credentials or production secrets.

---

## 🌿 Git Workflow

The main development branch is:

`dev`

All integrated development work should be synchronized with this branch.

### Recommended workflow

```bash
# Clone the repository
git clone <repository-url>

# Enter the project
cd MediRendez-vous

# Switch to the development branch
git checkout dev

# Update local branch
git pull origin dev

# Create a feature branch
git checkout -b feature/feature-name
```

After completing a feature:

```bash
git add .
git commit -m "feat: describe implemented functionality"
git push -u origin feature/feature-name
```

Merge changes into `dev` through a reviewed Pull Request.

### Commit Convention

| Prefix | Usage |
|---|---|
| feat | New functionality |
| fix | Bug fixes |
| style | UI and styling changes |
| refactor | Code restructuring |
| test | Tests |
| docs | Documentation |
| chore | Configuration and maintenance |

---

## 🚀 Local Development Setup

### Prerequisites

Install the following:

- Node.js (LTS version compatible with the selected Angular and NestJS versions).
- npm.
- MySQL Server.
- MySQL Workbench (optional).
- Git.

### 1. Clone the repository

```bash
git clone <repository-url>
cd MediRendez-vous
git checkout dev
```

### 2. Configure MySQL

Create the development database and a local application account. Replace the placeholder password with a private local value:

```sql
CREATE DATABASE medirdv
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

CREATE USER 'medirdv_app'@'127.0.0.1' IDENTIFIED BY 'replace_with_a_local_password';
GRANT ALL PRIVILEGES ON medirdv.* TO 'medirdv_app'@'127.0.0.1';
```

### 3. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and set local values, including a `SEED_PASSWORD` of at least 12 characters and a unique `JWT_SECRET` of at least 32 characters. Generate a local secret with:

```bash
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Replace the JWT placeholder in `.env`; the backend refuses to start with the example placeholder. The `.env` file is ignored by Git; never commit real credentials.

### 4. Install dependencies

Install each application's locked dependencies from its own directory:

```bash
cd backend
npm ci

cd ../frontend
npm ci
```

### 5. Run database migrations and seed data

Run these commands from `backend/` after MySQL is running and `backend/.env` is configured:

```bash
npm run db:migrate
npm run db:seed
```

Migrations are explicit; the application does not synchronize the schema automatically. The development seed is disabled when `NODE_ENV=production`.

The seed creates development accounts `admin@example.test`, `doctor@example.test`, and `patient@example.test`. They use the local `SEED_PASSWORD` value.
The seed only creates missing records; it does not reset existing passwords, appointment states, or availability states. If the example slot is already booked, cancel its appointment if it belongs to the test patient or use another available slot.

The notification read-state migration verifies any pre-existing `readAt` column is nullable `datetime(6)` and skips the `ALTER TABLE` when that exact column already exists.

### Authentication endpoints

- `POST /auth/login` accepts `{ "email": "...", "password": "..." }` and returns a bearer token plus the public user profile.
- `GET /auth/profile` requires `Authorization: Bearer <accessToken>` and returns the current active user's profile.
- `POST /auth/logout` requires a bearer token. The Angular app clears its session token on logout; as access tokens are stateless, an issued token remains usable until its 15-minute expiry.

The Angular app stores the access token in `sessionStorage`, attaches it only to requests to the configured backend origin, and restricts patient, doctor and administrator dashboard routes by role. Backend token, active-account and role checks are enforced on protected business endpoints. Client-side checks are for navigation only and are not an authorization boundary.

### Doctor and availability endpoints

- `GET /doctors?specialty=<text>&page=1&limit=20` and `GET /doctors/:id` are available to patients and administrators. Results contain only active doctor accounts and public name/specialty fields.
- `GET /doctors/:id/availability` and `GET /availability?doctorId=<id>&from=<ISO datetime>&to=<ISO datetime>` return future available slots to patients and administrators.
- `GET /availability/my` returns the authenticated doctor's schedule.
- Doctors can `POST /availability`, `PATCH /availability/:id`, and `DELETE /availability/:id` for their own slots.

Availability mutations require timezone-qualified ISO date-times, future intervals, and reject overlaps. Writes lock the doctor's profile while checking the schedule so concurrent requests through this API cannot create conflicting intervals. Only available slots can be updated or deleted; a slot referenced by any appointment history cannot be physically deleted.

### Appointment and notification endpoints

- `POST /appointments` books a selected availability for the authenticated patient. The service locks and validates the slot, writes the appointment and booking notifications in one transaction, and returns a conflict if the slot has already been booked.
- `GET /appointments/my?page=1&limit=20` returns the authenticated patient's appointments or the authenticated doctor's own schedule. `GET /appointments/:id` checks patient/doctor ownership; administrators can view authorized appointment details.
- `PATCH /appointments/:id/cancel` cancels a confirmed appointment only when it is at least 24 hours before its start. The cancellation preserves the appointment history, frees the slot, and records notifications in the same transaction.
- `GET /notifications?page=1&limit=20` lists notifications for the authenticated recipient. `PATCH /notifications/:id/read` marks only that recipient's notification as read. Delivery status (`PENDING`, `SENT`, or `FAILED`) is separate from the `readAt` timestamp.

The active-appointment uniqueness constraint preserves cancelled appointments in history while preventing more than one confirmed appointment per availability. Notification delivery/retry processing is not implemented yet; booking and cancellation notifications are persisted as pending records.

Each Availability currently represents one bookable time interval. The schema does not prevent overlapping intervals for the same doctor, so availability mutations reject overlaps transactionally. Notification delivery and retry processing must happen after commit so delivery failures cannot undo a booking. Retry metadata is persisted, but no delivery worker is implemented yet.

### 6. Start the applications

Run each command in its corresponding application directory:

```bash
# In backend/
npm run start:dev

# In frontend/
npm start
```

The backend listens on port 3000 and the frontend development server on port 4200. The patient dashboard connects to doctor search, availability, appointment booking/cancellation, appointment history and notification endpoints. Doctor and administrator workflow pages are still placeholders.

### Manual browser smoke test

After migrations and seeding have completed:

1. Start the backend with `npm run start:dev` from `backend/` and the frontend with `npm start` from `frontend/`.
2. Open `http://localhost:4200/login` and sign in as `patient@example.test` using the local `SEED_PASSWORD`.
3. Search for `Family Medicine`. The development seed creates a future slot on **2030-01-15 from 09:00 to 09:30 UTC**. Set **From** to `2030-01-15` and **Through** to `2030-01-16`, select the development doctor, then view and choose the slot. Your browser may display the time in its local timezone.
4. Confirm the appointment. Verify it appears in the appointment list, then refresh the page to check persistence.
5. In Notifications, mark the booking notification as read. Delivery status may remain `PENDING` because no delivery worker is implemented.
6. Cancel the appointment (the seeded slot is more than 24 hours away). Verify it remains in history as cancelled, a cancellation notification appears, and the slot becomes available again.

To manually exercise the duplicate-booking conflict, sign in as the patient in two browser tabs and select the same slot in both before booking. Confirm it in one tab first, then confirm it in the other; the second request should report that the slot is no longer available. Patient access to `/doctor` or `/admin` should redirect to `/patient`. Doctor and administrator dashboards are placeholders, so their full workflows are not yet manually testable in the UI.

---

## 📁 Current Repository Structure

```text
MediRendez-vous/
├── frontend/                 # Angular workspace
├── backend/                  # NestJS modules, TypeORM entities, migrations, and seed
├── docs/                     # Requirements, report, and UML diagrams
├── .gitignore
└── README.md
```

---

## 📊 Project Status

| Component | Status |
|---|---|
| Product Goal and requirements | Defined |
| SCRUM organization | Planned |
| Architecture design | Documented |
| UML diagrams | Available |
| Angular frontend | Login/session flow and patient doctor search, booking, appointment history, cancellation and notification inbox implemented; doctor/admin dashboards remain placeholders |
| NestJS backend | Authentication, doctor search, availability, booking, cancellation and recipient-scoped notification APIs implemented |
| MySQL / TypeORM | Entities, initial schema and seed implemented; booking-integrity was verified against the dev database; apply migrations locally before running the current API |
| Authentication and authorization | Login, profile, logout, JWT verification, active-account checks, and server-side role guards implemented |
| Appointment workflows and notifications | Transactional booking/cancellation with history preservation; notification records and read state persisted; delivery worker pending |
| Automated tests | Backend unit/e2e and frontend unit tests cover core authentication, appointment, availability and patient UI/API behaviors; live MySQL integration coverage remains pending |

---

## 🎓 Academic Information

**Institution:** INSAT — Institut National des Sciences Appliquées et de Technologie

**Academic Year:** 2026–2027

**Methodology:** SCRUM

**Project:** MediRendez-vous — Medical Appointment Management System

