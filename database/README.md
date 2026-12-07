# UniManage — Database Setup

## Overview

UniManage uses Supabase PostgreSQL for database management, authentication, role-based access control and Row Level Security (RLS).

## Database Files

| File | Description |
|---|---|
| `schema.sql` | Database tables, functions, constraints, indexes and security policies |
| `seed.sql` | Default fee structures for ten university courses |

## Database Installation

### 1. Create a Supabase Project

- Visit https://supabase.com.
- Create a new project.
- Set a strong database password.
- Wait for the project initialization to complete.

### 2. Import the Database Schema

- Open the SQL Editor in your new Supabase project.
- Open `database/schema.sql` from this repository.
- Copy and execute the SQL content.
- Verify that all ten application tables are created.

The schema has been successfully restored and tested in an isolated local Supabase PostgreSQL environment using Docker.

### 3. Initialize Default Fee Structures

- Create a new SQL query.
- Copy the contents of `database/seed.sql`.
- Execute the query.
- Verify that the fee table contains ten course records.

The seed script does not overwrite existing course fee structures.

### 4. Configure Authentication

- Enable email authentication.
- Enable email confirmation.
- Configure the application Site URL.
- Add the required authentication callback and password reset redirect URLs.
- Configure a custom SMTP provider for production email delivery.

### 5. Create the First Administrator

Create an administrator account through Supabase Authentication and confirm its email address.

Copy the newly created user's UUID and execute the following SQL after replacing the placeholder:

```sql
INSERT INTO public.profiles (
    id,
    full_name,
    role,
    account_status
)
VALUES (
    'YOUR-AUTH-USER-UUID',
    'UniManage Administrator',
    'admin',
    'approved'
);
```

Administrator accounts must be created by an authorized database administrator.

Students and faculty can register through the application after their university records have been created.

### 6. Configure Application Environment Variables

Frontend:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-PUBLISHABLE-KEY
VITE_API_URL=http://localhost:8081/api
```

Backend:

```env
SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
SUPABASE_ANON_KEY=YOUR-PUBLISHABLE-KEY
```

Replace all placeholders with your own project configuration.

## Database Components

- 10 application tables
- 21 database functions
- 18 Row Level Security policies
- 10 primary keys
- 15 foreign keys
- 2 explicitly created indexes

## Security

- Row Level Security is enabled on all application tables.
- Role-based access is enforced for administrators, students and faculty.
- Student and faculty registrations require administrator approval.
- Authentication is managed by Supabase Auth.
- Never commit database passwords, SMTP credentials, service role keys or private environment files.
- Personal records and authentication accounts are not intended to be included in the repository.

## Verification

After installation, verify authentication, administrator access, student and faculty registration, examination management, fee management and leave management.

## Technology

- PostgreSQL
- Supabase
- Supabase Auth
- PL/pgSQL
- Row Level Security
- REST API integration