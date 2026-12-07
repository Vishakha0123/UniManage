
# 🎓 UniManage — University Management System

A modern, full-stack university management platform designed to simplify academic and administrative operations through a secure, responsive, and user-friendly web application.

UniManage is an upgraded version of my original Java Swing-based University Management System, redesigned using React.js, Spring Boot, and Supabase.

## 🚀 Live Deployment

UniManage is a full-stack University Management System deployed using cloud infrastructure.

| Resource | Link |
|---|---|
| Live Application | [Launch UniManage](https://uni-manage-three.vercel.app) |
| Backend API | [Spring Boot API](https://unimanage-backend-al9n.onrender.com) |
| Backend Health | [Health Status](https://unimanage-backend-al9n.onrender.com/actuator/health) |
| Source Code | [GitHub Repository](https://github.com/Vishakha0123/UniManage) |

### Deployment Infrastructure

| Component | Technology | Hosting Platform |
|---|---|---|
| Frontend | React.js + Vite | Vercel |
| Backend | Java 17 + Spring Boot | Render |
| Database | PostgreSQL | Supabase |
| Authentication | Supabase Auth + JWT | Supabase |
| Containerization | Docker | Render |

> **Note:** The backend is hosted on Render's free tier. The initial request after inactivity may take 50 seconds or longer due to a cold start. Subsequent requests are generally faster.

The application supports role-based access for administrators, students and faculty members. Protected features require authorized accounts.

## ✨ Features

### Administrator Portal

- Interactive dashboard with analytics and statistics
- Student management
- Faculty management
- Student and faculty registration approvals
- Examination and academic results management
- Fee structure and payment record management
- Student and faculty leave management
- Leave request approval and rejection
- Account settings and password management

### Student Portal

- Secure self-registration and email verification
- Administrator approval-based account activation
- Personalized student dashboard
- Personal and academic profile
- Examination results and percentages
- Fee structure and payment history
- Leave application and status tracking
- Account settings

### Faculty Portal

- Secure self-registration and email verification
- Administrator approval-based account activation
- Personalized faculty dashboard
- Personal and professional profile
- Leave application and history
- Account settings

### User Experience

- Modern SaaS-inspired interface
- Responsive desktop and mobile layouts
- Dark and light themes
- Smooth page transitions and animations
- Loading skeletons
- Toast notifications
- Form validation
- Temporary form draft persistence
- Lazy-loaded pages
- Optimized production bundles

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Java 17, Spring Boot |
| API | REST API |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth, JWT |
| Authorization | Spring Security, PostgreSQL RLS |
| Email Service | Brevo SMTP |
| Build Management | Maven, npm |
| Containerization | Docker |
| Version Control | Git and GitHub |
| Planned Frontend Hosting | Vercel |
| Planned Backend Hosting | Render |

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[Admin / Student / Faculty]
    F[React.js Frontend]
    A[Supabase Authentication]
    B[Spring Boot REST API]
    S[Spring Security JWT Validation]
    D[Supabase PostgreSQL]
    R[Row Level Security and RPC Functions]
    E[Brevo SMTP]

    U --> F
    F --> A
    F --> B
    B --> S
    S --> R
    R --> D
    A --> E
```

The frontend communicates with Spring Boot REST APIs using authenticated requests. Supabase provides authentication and PostgreSQL database services, while database policies and backend authorization checks enforce role-based access.

## 🔐 Security

- JWT-based authentication
- ES256 token signature verification
- Supabase JWKS integration
- Role-based access control
- Administrator approval for new accounts
- Email verification
- PostgreSQL Row Level Security
- Restricted database function permissions
- Server-side input validation
- Configurable CORS origins
- Password recovery
- Environment-based configuration
- Non-root Docker runtime
- Sensitive configuration excluded from version control

## 📁 Project Structure

```text
university-management-web/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   └── resources/
│   │   └── test/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── pom.xml
│   ├── mvnw
│   └── mvnw.cmd
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Java 17
- Node.js 22 or a compatible newer version
- npm
- Git
- Supabase project with the required database schema,
  authentication configuration, RLS policies and RPC functions
- Docker (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/Vishakha0123/UniManage.git
cd UniManage
```

The repository URL is planned and will become available after publication.

### 2. Frontend Configuration

Navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env.local` file using `.env.example` as a reference.

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-PUBLISHABLE-KEY
VITE_API_URL=http://localhost:8081/api
```

Start the frontend development server:

```bash
npm run dev
```

Frontend URL:

http://localhost:5173

### 3. Backend Configuration

Open a separate terminal and navigate to the backend directory.

```powershell
cd backend

$javaExe = (Get-Command java.exe).Source
$env:JAVA_HOME = Split-Path (Split-Path $javaExe)

$config = Get-Content ..\frontend\.env.local | ConvertFrom-StringData

$env:SUPABASE_URL = $config.VITE_SUPABASE_URL
$env:SUPABASE_ANON_KEY = $config.VITE_SUPABASE_ANON_KEY

.\mvnw.cmd spring-boot:run
```

Backend URL:

http://localhost:8081

Health endpoint:

http://localhost:8081/actuator/health

### 4. Environment Variables

#### Frontend

| Variable | Description |
|---|---|
| VITE_SUPABASE_URL | Supabase project URL |
| VITE_SUPABASE_ANON_KEY | Supabase public client key |
| VITE_API_URL | Spring Boot API base URL |

#### Backend

| Variable | Description |
|---|---|
| SUPABASE_URL | Supabase project URL |
| SUPABASE_ANON_KEY | Supabase public client key |
| PORT | Application port, defaults to 8081 |
| CORS_ALLOWED_ORIGINS | Comma-separated allowed frontend origins |

Never commit passwords, private keys, database credentials or service-role keys to the repository.

## 🗄️ Database

The application uses Supabase PostgreSQL to manage:

- Student records
- Faculty records
- User profiles
- Registration requests
- Examination subjects
- Examination marks
- Fee structures
- Fee payment records
- Student leave requests
- Faculty leave requests

Database access is controlled through Row Level Security (RLS) policies, role-based permissions and PostgreSQL RPC functions.

### Database Architecture

- 10 application tables
- 21 PostgreSQL functions
- 18 Row Level Security policies
- 10 primary keys
- 15 foreign keys
- 2 explicitly created indexes

### Database Setup

The repository includes the database schema, default seed data and installation documentation required to initialize a fresh Supabase database.

| File | Description |
|---|---|
| [schema.sql](database/schema.sql) | Complete application database schema |
| [seed.sql](database/seed.sql) | Default fee structures for ten courses |
| [README.md](database/README.md) | Database installation and configuration guide |

### Database Validation

The schema and seed scripts have been successfully restored and tested in an isolated local Supabase PostgreSQL environment using Docker.

- All ten application tables restored successfully.
- Row Level Security enabled on all application tables.
- All ten default course fee structures restored.
- No student, faculty or authentication accounts imported.
- Existing cloud database remained unaffected.

Full local Supabase Auth and REST API integration testing remains pending.

The database setup supports reproducible installation without requiring existing personal records or authentication credentials.

## 🧪 Testing

### Frontend

```bash
npm run lint
npm run build
npm run preview
```

### Backend

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd clean package
```

### Local Testing Results

| Test | Status |
|---|---|
| Administrator portal | Passed |
| Student portal | Passed |
| Faculty portal | Passed |
| Registration and approval | Passed |
| Email verification | Passed |
| Leave management | Passed |
| Account settings | Passed |
| Role-based access checks | Passed |
| Frontend ESLint | Passed |
| Frontend production build | Passed |
| Backend automated test | 1 passed |
| Backend JAR packaging | Completed |

Manual functional and authorization testing has been completed. Automated test coverage is currently limited and will be expanded in future releases.

## ⚡ Performance Optimization

The frontend implements route-based lazy loading, code splitting, reusable components and loading skeletons.

| Metric | Result |
|---|---|
| Original main JavaScript chunk | 1,287.31 kB |
| Optimized main JavaScript chunk | 82.58 kB |
| Main chunk size reduction | 93.59% |
| Optimized main chunk gzip size | 30.50 kB |
| Latest frontend build time | 3.64 seconds |
| Largest JavaScript chunk | 437.52 kB |
| Backend JAR size | 29.39 MB |

The reduction refers specifically to the main JavaScript chunk, not the total application download size.

## 🐳 Docker

Build the backend Docker image:

```bash
cd backend
docker build -t unimanage-backend .
```

The Dockerfile uses a multi-stage build with Maven and Java 17.

Runtime environment variables must be supplied separately.

Docker configuration is prepared; container runtime verification is pending.

## 🌐 Deployment

| Component | Platform | Status |
|---|---|---|
| Frontend | Vercel | Planned |
| Backend | Render | Planned |
| Database | Supabase | Configured |
| Authentication | Supabase Auth | Configured |
| Email | Brevo SMTP | Configured |

Live application and API links will be added after successful deployment.


## 📸 Application Screenshots

### Landing Page

![Landing Page](docs/screenshots/landing-page.png)

### Login and Registration

| Login | Registration |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Registration](docs/screenshots/registration.png) |

### Administrator Dashboard — Light Mode

![Light Mode](docs/screenshots/admin-dashboard-light.png)

### Administrator Dashboard — Dark Mode

![Dark Mode](docs/screenshots/admin-dashboard-dark.png)

### Fee Management

![Fee Management](docs/screenshots/fee-management.png)

### Mobile Responsive Design

<img src="docs/screenshots/mobile-view.png" alt="Mobile Responsive View" width="300">


## 🔄 Project Evolution

| Original Application | UniManage |
|---|---|
| Java Swing | React.js |
| Java desktop application | Spring Boot REST APIs |
| MySQL | Supabase PostgreSQL |
| Desktop interface | Responsive web interface |
| Local application | Cloud-ready architecture |
| Traditional login | JWT authentication |
| Basic management | Dedicated role-based portals |

Original project:

[University Management System](https://github.com/Vishakha0123/University-Management-System)

## 🔮 Future Enhancements

- Attendance management
- Timetable management
- Assignment management
- Online payment gateway integration
- Notification system
- Advanced academic analytics
- Report generation and export
- Expanded automated test coverage
- Continuous integration and deployment
- Database migration documentation

## 👩‍💻 Author

**Vishakha Kaushal**

Computer Science Graduate | Full-Stack Developer

GitHub: [Vishakha0123](https://github.com/Vishakha0123)

## 🙏 Acknowledgements

- Campus background photography sourced from [Unsplash](https://unsplash.com/).
- Icons provided by Lucide.
- Typography provided by Inter and Plus Jakarta Sans.
- Third-party libraries and assets remain subject to their respective licenses.

## Known Limitations

- The backend uses Render's free hosting tier, which may introduce cold-start delays after inactivity.
- Administrator, student and faculty features require authorized accounts.
- Fee management records payments but does not integrate an online payment gateway.
- Some search and filtering operations are limited to the currently loaded page.
- Automated test coverage is limited; functional testing has also been performed manually.
- The database schema and seed restoration have been validated locally, but the complete local Supabase service stack has not been fully tested.

## Future Enhancements

- Online fee payment gateway integration.
- Attendance management.
- Automated email notifications.
- Advanced reporting and analytics.
- Server-side search and filtering.
- Expanded automated test coverage.
- Production performance monitoring.

## 📄 License

This project is licensed under the [MIT License](LICENSE).

Copyright © 2026 Vishakha Kaushal.

Third-party libraries and assets remain subject to their respective licenses.

---

Developed to demonstrate full-stack development, REST API design,
database management, authentication, authorization, responsive UI
design and cloud deployment skills.
