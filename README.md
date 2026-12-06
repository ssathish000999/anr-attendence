# AttendPulse — Single-Admin Attendance Tracker (MERN)

## Setup & Run (Windows PowerShell)

### 1. Prerequisites
- Node.js 18+
- MongoDB (local service or MongoDB Atlas URI)

### 2. Configure Environment Variables
```powershell
Copy-Item server\.env.example server\.env
Copy-Item myapp\.env.example myapp\.env
```
Edit `server\.env` with your `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

### 3. Install Dependencies
```powershell
npm --prefix server install
npm --prefix myapp install
```

### 4. Seed Admin (& Optional 100 Demo Employees)
```powershell
# Admin only
npm --prefix server run seed

# Admin + 100 demo employees
npm --prefix server run seed -- --demo
```

### 5. Run Both Server and Client
```powershell
npm run dev:all
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1`
