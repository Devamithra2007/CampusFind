# CampusFind — Campus Lost & Found Portal

> **“Lost Something? Find It. Found Something? Return It.”**

CampusFind is a full-stack, community-driven lost and found web application designed for university campuses. It connects students, faculty, and campus security staff through a centralized, real-time item registry with secure ownership verification and role-based claim workflows, styled in a modern **Black & Emerald** dark theme.

---

## Features & Functionalities

- **Live Campus Item Registry (`index.html`)**
  - Real-time catalog displaying both **Lost** and **Found** items synced with the MySQL database (with offline demo fallback).
  - Segmented tab switcher (**All Items**, **Lost Items**, **Found Items**) with live item count badges.
  - Instant keyword search, category dropdown, quick-filter category pills, and one-click filter reset.
  - Interactive **Item Details & Claim Modal** with verification prompts and ownership claim / finder location update submission.
- **Lost & Found Reporting (`report-lost.html`, `report-found.html`)**
  - Structured forms with real-time field validation, non-future date enforcement, dynamic custom **"Other"** campus location input, and live 300-character description counter.
  - Drag-and-drop & keyboard-accessible image upload with client-side preview and backend MIME/size validation (`JPG`, `JPEG`, `PNG`, max 5 MB).
  - Generates unique tracking references (e.g., `#CF-2026-L1001`, `#CF-2026-F1001`).
- **Authentication & Role-Based Access (`login.html`, `register.html`)**
  - Student, Faculty, and Staff account registration with real-time regex validation, password visibility toggles, and live 4-level password strength meter.
  - Password hashing with `bcryptjs` (10 salt rounds) and stateless JWT authentication (`7d` expiration).
  - Quick Demo Student / Staff autofill buttons on the Sign In page.
  - Role-based authorization (`student`, `faculty`, `staff`, `admin`) protecting claim approvals, claim rejections, and item updates/deletions.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3 (Custom Black & Emerald Design System, Flexbox/Grid), Vanilla JavaScript (ES6+) |
| **Backend** | Node.js, Express.js (`v4.21.2`) |
| **Database** | MySQL / MariaDB (`mysql2/promise` connection pool) |
| **Authentication & Security** | `jsonwebtoken` (JWT), `bcryptjs`, CORS, parameterized SQL queries |
| **File Uploads & Config** | `multer` (disk storage, 5 MB limit, JPG/PNG filter), `dotenv` |

---

## Project Folder Structure

```text
CampusFind/
├── index.html                      # Main landing page, live catalog & claim modal
├── login.html                      # Sign-in page with demo account autofill
├── register.html                   # Registration page with live password strength meter
├── report-lost.html                # Lost item reporting form
├── report-found.html               # Found item reporting form
├── README.md                       # Project documentation
├── .gitignore                      # Git exclusions (.env, node_modules, uploads, logs)
│
├── assets/
│   ├── icons/                      # SVG UI icons
│   └── images/                     # Brand shield badge, hero graphic & item SVGs
│
├── css/
│   ├── style.css                   # Core Black & Emerald design tokens, layout & modals
│   ├── login.css                   # Split-screen authentication page styles
│   ├── report.css                  # Report form, dropzone & success modal styles
│   └── responsive.css              # Tablet & mobile responsive breakpoints
│
├── js/
│   ├── validation.js               # Client-side regex rules & password strength evaluator
│   ├── auth.js                     # Login, registration, JWT session & toast notifications
│   ├── report.js                   # Report submission, image preview & form validation
│   └── main.js                     # Catalog fetching, search/filtering & modal claims
│
├── docs/
│   ├── PROJECT_EVALUATION_REPORT.md
│   └── screenshots/                # UI previews
│
└── backend/
    ├── server.js                   # Express server entry point & static file hosting
    ├── package.json                # Backend dependencies & npm scripts
    ├── .env.example                # Safe environment variable template
    ├── config/db.js                # MySQL connection pool
    ├── controllers/                # Auth, Lost Items, Found Items & Claims controllers
    ├── middleware/                 # JWT auth, RBAC, Multer uploads & error handlers
    ├── models/database.sql         # MySQL schema & seed data
    ├── routes/                     # Express REST API routes
    ├── uploads/                    # Uploaded item images (ignored by Git except .gitkeep)
    └── test_suite.js               # Automated backend API test suite
```

---

## Installation Instructions

### Prerequisites
- **Node.js** v18+ (tested on v22.18.0)
- **npm**
- **MySQL 8.0+** or **MariaDB 10.4+** (e.g., via XAMPP)

### 1. Clone the Repository
```bash
git clone https://github.com/Devamithra2007/CampusFind.git
cd CampusFind
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and update the values for your local MySQL server:

```bash
# Inside backend/
cp .env.example .env
```

On Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusfind
DB_PORT=3306
JWT_SECRET=replace_with_a_long_random_secret_key
```

> **Note:** If you use XAMPP MySQL on port `3307`, set `DB_PORT=3307` and leave `DB_PASSWORD=` empty if no root password is set.

### 4. Set Up & Seed the MySQL Database
Start your MySQL server, then import `backend/models/database.sql`:

```bash
mysql -u root -p < backend/models/database.sql
```

Or in Windows PowerShell (XAMPP MySQL):
```powershell
Get-Content "backend\models\database.sql" | & "C:\xampp\mysql\bin\mysql.exe" -u root -P 3307
```

This creates the `campusfind` database, tables (`users`, `lost_items`, `found_items`, `claim_requests`), and pre-seeded demo users/items.

#### Demo Accounts (Seeded)
| Role | Email | Password |
| :--- | :--- | :--- |
| Student | `alex.chen@campus.edu` | `CampusFind#2026` |
| Faculty | `sarah.jenkins@campus.edu` | `CampusFind#2026` |
| Staff | `jane.smith@campus.edu` | `CampusFind#2026` |
| Admin | `admin@campusfind.edu` | `CampusFind#2026` |

---

## Running the Frontend & Backend

The Express server in `backend/server.js` serves **both** the REST API (`/api/*`) and the static frontend (`index.html`, `login.html`, `register.html`, `report-lost.html`, `report-found.html`):

```bash
cd backend
npm start
```

For development with auto-reload:
```bash
cd backend
npm run dev
```

Once running, open your browser and visit:
- **Main Portal:** `http://localhost:5000/index.html`
- **API Health Check:** `http://localhost:5000/api/health`

*(Optional)* If you serve the frontend separately on a static server (e.g., VS Code Live Server on port `5500`), ensure the backend is also running on `http://localhost:5000`.

---

## Running Tests

With the MySQL database and backend server running (`npm start`), run the backend API test suite from `backend/`:

```bash
cd backend
npm test
```

---

## Screenshots

### Home & Active Campus Items Registry
![CampusFind Home Page](docs/screenshots/home.png)

### Sign In Portal
![CampusFind Login Page](docs/screenshots/login.png)

### Report Found Item Form
![CampusFind Report Found Page](docs/screenshots/report-found.png)

---

## Future Enhancements

- Automated email notifications (Nodemailer / SMTP) when matching lost and found items are reported.
- Dedicated Admin & Campus Security Dashboard UI for reviewing, approving, and rejecting pending claims in-browser.
- Image similarity / keyword auto-matching score between lost and found reports.
- User profile page for tracking personal submitted reports and claim statuses.
- Rate limiting and refresh-token rotation for production deployments.
