# Meowvement — Cat Rescue & Adoption Management System

**Developer:** Joveylaine P. De Guzman  
**Live Application:** https://meowvement.vercel.app

## Overview
**Meowvement** is a full-stack web application designed to streamline stray cat reporting, shelter intake management, and cat adoption workflows. The platform connects community members with shelter administrators through real-time stray reporting, structured adoption screening, role-based administration, and digital adoption certificates.

---

## Tech Stack
- **Frontend:** React (Vite), React Router, Axios, Custom CSS, HTML5 Canvas (`Stray Dash` mini-game)
- **Backend:** Node.js, Express.js, JWT Authentication, Multer (image uploads), Nodemailer (OTP & notifications)
- **Database:** MySQL
- **Deployment:** Vercel (Frontend) & Railway (Backend + MySQL)

---

## Folder Structure
```text
SOURCE_CODE/
├── README.md
├── backend/
│   ├── middleware/       # JWT authentication and role guards
│   ├── routes/           # REST API endpoints (auth, users, cats, strayReports, adoptionRequests, dashboard, reports, logs)
│   ├── uploads/          # Uploaded stray and shelter cat images
│   ├── utils/            # Helper utilities (activity logging, duplicate checks, phone validation)
│   ├── db.js             # MySQL connection pool configuration
│   ├── seedAdmin.js      # Head Admin account seeder
│   ├── server.js         # Express entry point
│   ├── package.json
│   └── package-lock.json
└── frontend/
    ├── public/           # Static assets and branding
    ├── src/
    │   ├── components/   # Reusable UI components (CatAvatar, Stray Dash game, modals, layout)
    │   ├── context/      # AuthContext for session and user state management
    │   ├── pages/        # Public, Member Portal, and Admin Portal views
    │   ├── styles/       # Modular CSS stylesheets
    │   ├── api.js        # Configured Axios client
    │   ├── App.jsx       # Route definitions and protected routes
    │   └── main.jsx      # React entry point
    ├── index.html
    ├── vite.config.js
    ├── vercel.json
    ├── package.json
    └── package-lock.json
```

---

## Key Features & User Roles

### 1. Public Access
- **Landing, About & Terms:** Shelter overview, RA 10173 Data Privacy notice, and Software Development Agreement.
- **Account Registration & OTP Verification:** Email registration protected by a 6-digit One-Time Password (OTP) verification flow and password recovery.

### 2. Member / Client Portal
- **Member Dashboard:** Personal activity metrics, recent adoption requests, and the interactive **Stray Dash** banner mini-game.
- **Report a Stray & My Reports:** Submit stray sightings with photo upload, map location pin, and health condition notes; edit or track report statuses (`Reported`, `Under Review`, `Rescued`).
- **Browse Cats & Adoption Requests:** Filter adoptable cats by breed, gender, and age; submit adoption screening forms; track application statuses; and download/view a **Digital Adoption Certificate** upon approval.
- **Profile Settings:** Customize account details, password, and persistent cat avatars.

### 3. Admin Portal
- **Operational Dashboard:** Real-time counts for stray reports, shelter cats, pending requests, approved adoptions, and registered users.
- **Manage Stray Reports:** Review incoming community reports, update rescue statuses, and promote rescued cats directly to the shelter catalog.
- **Manage Cats:** Full CRUD management of shelter cats, including vaccination and spay/neuter status indicators.
- **Manage Adoption Requests:** Review applicant screening responses and approve or decline requests with shelter remarks.
- **Manage Users, Reports & Activity Logs:** Role-based user directory, filterable SQL-joined analytics reports, and a timestamped system audit log.

---

## Local Setup & Installation

### Prerequisites
- Node.js (v18 or higher)
- MySQL Server

### 1. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file inside `backend/` with your local database and server settings:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=meowvement
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your_sender_email@gmail.com
EMAIL_PASS=your_app_password
CLIENT_URL=http://localhost:5173
```
Seed the initial admin account (if starting with an empty database) and start the API server:
```bash
node seedAdmin.js
npm start
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```
Create a `.env` file inside `frontend/`:
```env
VITE_API_URL=http://localhost:5000/api
```
Start the Vite development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.