# CampusFind — Backend Documentation

Welcome to the backend documentation for **CampusFind**, the centralized digital lost and found network for university campuses.

This backend provides a robust, beginner-friendly RESTful API built with **Node.js**, **Express.js**, and **MySQL**, adhering to industry-standard security and architectural practices.

---

## 📁 1. Project & Directory Architecture

```text
CampusFind/
│
├── index.html                   # CampusFind main landing & inventory page
├── login.html                   # Sign in portal
├── register.html                # Account creation portal
├── report-lost.html             # Lost item filing page
├── report-found.html            # Found item filing page
├── css/                         # Frontend styling (untouched)
├── js/
│   ├── validation.js            # Client-side input validation & regex rules
│   ├── auth.js                  # Authentication logic & session management
│   ├── report.js                # Report forms handling & image upload preview
│   └── main.js                  # Catalog search, filter, and modal claims
│
└── backend/
    ├── server.js                # Main Express server entry point
    ├── package.json             # Backend dependencies and run scripts
    ├── .env                     # Environment variables (credentials & ports)
    ├── .env.example             # Template for environment configuration
    ├── .gitignore               # Ignored files (node_modules, uploads, .env)
    │
    ├── config/
    │   └── db.js                # MySQL2 Promise connection pool
    │
    ├── controllers/
    │   ├── authController.js    # User registration, login, and profile
    │   ├── lostItemController.js# Lost item CRUD and search/filter
    │   ├── foundItemController.js# Found item CRUD and search/filter
    │   └── claimController.js   # Ownership claims and admin approval
    │
    ├── routes/
    │   ├── authRoutes.js        # Auth endpoint routing (/api/auth)
    │   ├── lostItemRoutes.js    # Lost item routing (/api/lost-items)
    │   ├── foundItemRoutes.js   # Found item routing (/api/found-items)
    │   └── claimRoutes.js       # Claims routing (/api/claims)
    │
    ├── middleware/
    │   ├── authMiddleware.js    # JWT verification & role-based permissions
    │   ├── uploadMiddleware.js  # Multer image upload (5MB max, JPG/PNG)
    │   └── errorMiddleware.js   # Centralized error & 404 handlers
    │
    ├── models/
    │   └── database.sql         # Database schema, foreign keys & seed data
    │
    └── uploads/                 # Storage for user-uploaded item photos
```

---

## ⚙️ 2. Technology Stack & Requirements

* **Node.js**: v16.0+ (Tested on v22.18.0)
* **Express.js**: v4.21.2
* **MySQL / MariaDB**: 5.7+ / 8.0+ / MariaDB 10.4+
* **Authentication**: JSON Web Tokens (`jsonwebtoken`)
* **Password Hashing**: `bcryptjs` (salt rounds: 10)
* **File Uploads**: `multer` (5MB limit, JPG/PNG validation)
* **CORS**: `cors` enabled for seamless cross-origin communication
* **Configuration**: `dotenv`

---

## 🗄️ 3. Database Setup (MySQL)

### Step 3.1: Create & Seed the Database

1. Ensure MySQL is running on port `3306` (e.g. via XAMPP MySQL or MySQL Server 8.0).
2. Open terminal in the project directory and import `database.sql`:

**Via MySQL CLI:**
```bash
mysql -u root -p < backend/models/database.sql
```

**Via PowerShell:**
```powershell
Get-Content "backend\models\database.sql" | & "C:\xampp\mysql\bin\mysql.exe" -u root
```

**Via phpMyAdmin / MySQL Workbench:**
Open `backend/models/database.sql` and run the script. It creates:
* Database: `campusfind`
* Tables:
  1. `users` (id, full_name, student_staff_id, email, password, role, created_at)
  2. `lost_items` (id, user_id, item_name, category, date_lost, time_lost, location, description, identifying_details, approximate_value, contact_method, image_path, status, created_at, updated_at)
  3. `found_items` (id, user_id, item_name, category, date_found, time_found, location, description, identifying_details, current_location, contact_method, image_path, status, created_at, updated_at)
  4. `claim_requests` (id, item_type, item_id, claimant_id, proof, status, created_at, updated_at)
* Pre-seeded demo users and catalog inventory matching the frontend demonstration items.

### Pre-Seeded Demo Accounts

| Full Name | Role | Email | Password | Campus ID |
| :--- | :--- | :--- | :--- | :--- |
| Alex R. Chen | `student` | `alex.chen@campus.edu` | `CampusFind#2026` | `STU-2024-8841` |
| Dr. Sarah Jenkins | `faculty` | `sarah.jenkins@campus.edu` | `CampusFind#2026` | `STAFF-2022-104` |
| Officer Marcus Vance | `admin` | `admin@campusfind.edu` | `CampusFind#2026` | `ADM-2020-001` |
| Security Officer Jane Smith | `staff` | `jane.smith@campus.edu` | `CampusFind#2026` | `SEC-2023-552` |

---

## 🔐 4. Environment Variables (`.env`)

Create or review `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=campusfind
DB_PORT=3306
JWT_SECRET=campusfind_jwt_secure_secret_key_2026_dev
```

*(Note: Replace `DB_PASSWORD` with your MySQL root password if one is set)*

---

## 🚀 5. How to Run the Server

Navigate to the `backend` folder and start the server:

```bash
cd backend
npm install
npm start
```

Or for automatic reload during development:

```bash
npm run dev
```

The server will be accessible at:
```text
http://localhost:5000
```

---

## 📡 6. Complete REST API Reference

### 6.1 System Health
* `GET /api/health`
  * Description: Health check
  * Response: `{ "success": true, "message": "CampusFind API is running" }`

---

### 6.2 Authentication (`/api/auth`)

#### `POST /api/auth/register`
* **Access**: Public
* **Body** (`JSON`):
  ```json
  {
    "full_name": "Jordan Lee",
    "student_staff_id": "STU-2026-9901",
    "email": "jordan.lee@campus.edu",
    "password": "Password#123",
    "confirm_password": "Password#123",
    "role": "student"
  }
  ```
* **Response** (`201 Created`):
  ```json
  {
    "success": true,
    "message": "Account created successfully",
    "token": "eyJhbGciOi...",
    "user": {
      "id": 5,
      "name": "Jordan Lee",
      "email": "jordan.lee@campus.edu",
      "student_staff_id": "STU-2026-9901",
      "role": "student"
    }
  }
  ```

#### `POST /api/auth/login`
* **Access**: Public
* **Body** (`JSON`):
  ```json
  {
    "email": "alex.chen@campus.edu",
    "password": "CampusFind#2026"
  }
  ```
* **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "message": "Login successful",
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "name": "Alex R. Chen",
      "email": "alex.chen@campus.edu",
      "role": "student"
    }
  }
  ```

#### `GET /api/auth/me`
* **Access**: Protected (`Bearer <token>`)
* **Response** (`200 OK`): Current logged-in user profile.

---

### 6.3 Lost Items (`/api/lost-items`)

* **`POST /api/lost-items`**
  * **Access**: Public or Authenticated (if logged in, automatically links to user)
  * **Content-Type**: `multipart/form-data` or `application/json`
  * **Fields**: `item_name`, `category`, `date_lost`, `time_lost`, `location`, `location_other`, `description`, `identifying_details`, `approximate_value`, `contact_method`, `image` (file, optional).
  * **Response** (`201 Created`): Returns item record and unique reference (e.g. `#CF-2026-L1001`).

* **`GET /api/lost-items`**
  * **Access**: Public
  * **Query Parameters**:
    * `search`: keyword search in name, description, location, category
    * `category`: filter by category (e.g. `Electronics`, `Bags`, `Wallets`)
    * `location`: filter by campus location (e.g. `Library`, `Canteen`)
    * `status`: filter by status (`active`, `matched`, `claimed`, `returned`)
    * `my=true`: returns only items reported by logged-in user (requires Bearer token)

* **`GET /api/lost-items/:id`**
  * **Access**: Public
  * **Response**: Single item record with reporter details.

* **`PUT /api/lost-items/:id`**
  * **Access**: Owner or Staff/Admin
  * **Description**: Updates item details or status.

* **`DELETE /api/lost-items/:id`**
  * **Access**: Owner or Admin
  * **Description**: Removes the item record and stored image.

---

### 6.4 Found Items (`/api/found-items`)

* **`POST /api/found-items`**
  * **Access**: Public or Authenticated
  * **Content-Type**: `multipart/form-data` or `application/json`
  * **Fields**: `item_name`, `category`, `date_found`, `time_found`, `location`, `location_other`, `description`, `identifying_details`, `current_location`, `contact_method`, `image` (file, optional).
  * **Response** (`201 Created`): Returns found item record and unique reference (e.g. `#CF-2026-F1001`).

* **`GET /api/found-items`**
  * **Access**: Public
  * **Query Parameters**:
    * `search`, `category`, `location`, `status`, `my=true`

* **`GET /api/found-items/:id`**
  * **Access**: Public
  * **Response**: Single found item record.

* **`PUT /api/found-items/:id`**
  * **Access**: Owner or Staff/Admin
  * **Description**: Updates found item record.

* **`DELETE /api/found-items/:id`**
  * **Access**: Owner or Admin
  * **Description**: Deletes item record.

---

### 6.5 Claims Management (`/api/claims`)

* **`POST /api/claims`**
  * **Access**: Authenticated (`Bearer <token>`)
  * **Body**:
    ```json
    {
      "item_type": "found",
      "item_id": 1,
      "proof": "I lost this black wallet near desk 14 with my initials AC engraved inside."
    }
    ```
  * **Response** (`201 Created`): Creates pending claim.

* **`GET /api/claims/my`**
  * **Access**: Authenticated (`Bearer <token>`)
  * **Description**: Retrieves all claims submitted by the logged-in user.

* **`GET /api/claims`**
  * **Access**: Staff or Admin (`Bearer <token>`)
  * **Description**: Retrieves all claims across the campus network with claimant details.

* **`PUT /api/claims/:id/approve`**
  * **Access**: Staff or Admin (`Bearer <token>`)
  * **Description**: Approves claim and automatically transitions the item status to `claimed`.

* **`PUT /api/claims/:id/reject`**
  * **Access**: Staff or Admin (`Bearer <token>`)
  * **Description**: Rejects fraudulent or invalid claims.

---

## 🛡️ 7. Security Best Practices

1. **Password Hashing**: `bcryptjs` with salt work factor 10. Passwords are never stored or logged in plain text.
2. **JWT Authentication**: Industry-standard bearer tokens signed with secret key.
3. **Role-Based Access Control**:
   * Normal students cannot access administrative endpoints or approve claims (`403 Forbidden`).
   * Items can only be modified/deleted by the creator or verified administrator.
4. **Parameterized SQL Queries**: All queries use MySQL2 prepared statements (`?` placeholders) to eliminate SQL injection risks.
5. **Input Validation**: Double-layer validation architecture:
   ```text
   Frontend Client Validation (HTML5 + Regex in validation.js)
                  ↓
   Backend Server Validation (Sanitization & type-checking in controllers)
                  ↓
   MySQL Constraints & Foreign Keys
   ```
6. **File Upload Security**:
   * Accepts only MIME types `image/jpeg` and `image/png`.
   * Enforces a strict 5 MB file size limit.
   * Generates randomized, collision-resistant filenames to prevent path traversal.
   * Upload directory is served as static read-only files.

---

## 🌐 8. How the Frontend Connects to the Backend

The frontend communicates with the backend via vanilla browser `fetch()` APIs:

1. **Authentication (`js/auth.js`)**:
   * Submitting `login.html` sends a `POST /api/auth/login` request.
   * On success, the JWT token and user profile are saved in `localStorage.campusfind_session`.
   * Submitting `register.html` sends a `POST /api/auth/register` request.
   * The navbar dynamically reflects the logged-in state across all pages.

2. **Item Reporting (`js/report.js`)**:
   * Both `report-lost.html` and `report-found.html` submit `multipart/form-data` payloads to `POST /api/lost-items` and `POST /api/found-items`.
   * If the user selected an image file, it is automatically uploaded to `backend/uploads/`.
   * The response returns the server-generated reference ticket which is displayed in the success popup.

3. **Catalog & Claims (`js/main.js`)**:
   * On page load, `index.html` calls `GET /api/found-items` to dynamically load inventory stored in MySQL.
   * The live search box and category filter pills filter the database results.
   * Submitting the verification modal submits a `POST /api/claims` payload with the user's JWT token.

*Graceful Offline Fallback*: If the backend server is stopped or unreachable, the frontend gracefully falls back to local storage and offline demo accounts, ensuring the interface never crashes.

---

## 🧪 9. Running Automated Tests

An automated test suite is provided to verify all backend endpoints:

```bash
node scratch/test-apis.js
```

Expected result:
```text
=== Starting CampusFind API Tests ===
[PASS] GET /api/health
[PASS] POST /api/auth/login (Student)
[PASS] POST /api/auth/login (Admin)
[PASS] POST /api/auth/login (Invalid Password returns 401)
[PASS] POST /api/auth/register (New User)
[PASS] POST /api/auth/register (Duplicate Email returns 400)
[PASS] GET /api/auth/me (Authenticated user profile)
[PASS] POST /api/lost-items (Create lost item)
[PASS] GET /api/lost-items?category=Accessories
[PASS] GET /api/lost-items?search=Casio
[PASS] PUT /api/lost-items/:id (Update lost item)
[PASS] POST /api/found-items (Create found item)
[PASS] GET /api/found-items (All found items)
[PASS] GET /api/found-items?category=Electronics
[PASS] GET /api/found-items/:id
[PASS] POST /api/claims (Submit Claim)
[PASS] GET /api/claims/my (View claimant claims)
[PASS] GET /api/claims (Admin view all claims)
[PASS] GET /api/claims (Normal student forbidden -> 403)
[PASS] PUT /api/claims/:id/approve (Admin approves claim)
[PASS] Item status transitioned to "claimed" upon claim approval
[PASS] DELETE /api/lost-items/:id (Owner delete item)
[PASS] DELETE /api/found-items/:id (Admin delete item)
=== API Tests Summary: 23 Passed, 0 Failed ===
```
