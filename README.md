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
| Testing | Jest / Supertest | Unit and integration testing |
| Version Control | Git / GitHub | Source code management |
| Project Management | Jira | SCRUM organization and tracking |

---

## 🧩 Functional Modules

### 1. Authentication and User Management

- User login and logout.
- Password hashing.
- JWT-based authentication.
- Role-based access control.
- Patient, doctor and administrator accounts.
- Input validation.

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
- Angular CLI.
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

Create the development database:

```sql
CREATE DATABASE medirdv
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

### 3. Configure environment variables

Create a backend `.env` file using the project's environment template.

Example:

```env
NODE_ENV=development
PORT=3000

DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_local_password
DB_DATABASE=medirdv

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1h
```

Never commit `.env` files containing credentials.

### 4. Install dependencies

Run the installation command in each application directory:

```bash
npm install
```

### 5. Start the applications

The exact commands depend on the final repository structure and package scripts.

Typical development commands:

```bash
# Backend
npm run start:dev

# Frontend
ng serve
```

The frontend and backend should be configured to communicate through the REST API.

---

## 📁 Proposed Repository Structure

```text
MediRendez-vous/
│
├── frontend/
│   └── Angular application
│
├── backend/
│   └── NestJS application
│
├── database/
│   ├── migrations/
│   └── seeds/
│
├── docs/
│   ├── architecture/
│   ├── diagrams/
│   └── mockups/
│
├── .gitignore
├── README.md
└── package.json
```

The final structure may evolve according to implementation requirements.

---

## 📊 Project Status

| Component | Status |
|---|---|
| Product Goal and requirements | Defined |
| SCRUM organization | Planned |
| Architecture design | Documented |
| UML diagrams | Available |
| Frontend | Development |
| Backend | Development |
| MySQL integration | Development |
| Authentication | To implement / verify |
| Appointment management | To implement / verify |
| Notification system | To implement / verify |
| Testing | To complete |

---

## 🎓 Academic Information

**Institution:** INSAT — Institut National des Sciences Appliquées et de Technologie

**Academic Year:** 2026–2027

**Methodology:** SCRUM

**Project:** MediRendez-vous — Medical Appointment Management System

