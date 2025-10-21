## 1. Entities / DB Models

### Student

- **id** (PK)
- **name**
- **email**
- **department**
- **enrolledAt** (timestamp)
- **createdBy** (FK to User who registered)

### User

- **id** (PK)
- **name**
- **email**
- **role** (admin or staff)

### Department

- **id** (PK)
- **name**
- *Optional:* description

---

## 2. Roles & Permissions

| Role  | Can Do                                                                 |
|-------|------------------------------------------------------------------------|
| Staff | Register students, view student details                                |
| Admin | Everything staff can do + see more fields/details, maybe edit/delete students |

---

## 3. Pages / UI

- **Server-side rendered (SSR) for SEO**
    - `/students` – list of students (SSR)
    - `/departments` – list of departments (SSR)
- **SPA interactions**
    - `/students/[id]` – student detail (fetch client-side)
    - `/students/new` – enroll a student (client-side form)
    - `/login` – Clerk handles it
    - `/admin` – admin dashboard (optional, can just be filtered `/students`)

---

## 4. API Endpoints (Express)

- `POST /api/students` – create student (staff + admin)
- `GET /api/students` – get all students (SSR for list)
- `GET /api/students/:id` – get student detail (client-side)
- `PUT /api/students/:id` – update student (admin + staff)
- `DELETE /api/students/:id` – delete student (admin only)
- `GET /api/departments` – list departments
- `GET /api/student/department` – list student from some dept using departmentId
- `POST /api/user` Admin endpoint for creating users make user in clerk with role in metadata and also uploading that user to db users table with the clerk uid as the id column(admin only)
- more relational filters

👤 Users (Admin-only)

POST /api/users → creating users make user in clerk with role in metadata and also uploading that user to db users table with the clerk uid as the id column using prisma

GET /api/users → list all users (admins only)

GET /api/users/:id → get user detail (admin only)

PUT /api/users/:id → update user role or info (admin only)

DELETE /api/users/:id → remove user (admin only, also disables in Clerk)

🎓 Students

POST /api/students → create student (staff + admin, createdById auto-filled from Clerk user)

GET /api/students → list all students (SSR for admin dashboard, paginated)

GET /api/students/:id → student detail (client-side)

PUT /api/students/:id → update student (admin + staff, but only the one they created unless admin)

DELETE /api/students/:id → delete student (admin only)

🏫 Departments

POST /api/departments → create department (admin only)

GET /api/departments → list all departments

GET /api/departments/:id → department detail with student count

PUT /api/departments/:id → update department (admin only)

DELETE /api/departments/:id → delete department (admin only, maybe prevent if students exist)

🔗 Relational Queries

GET /api/departments/:id/students → list students in a department (filter by departmentId)

GET /api/users/:id/students → list students created by a particular staff/admin

GET /api/students?departmentId=xxx&createdById=yyy → flexible query filters (search + relations)

---

## 5. Auth / Middleware

- Use Clerk for auth: email + password
- Middleware to enforce roles:
    - **Staff** → create/view students
    - **Admin** → full access
- Protect API endpoints with role check

---

## 6. Frontend Tech Stack

- Next.js (app router if you want, SSR pages)
- Tailwind CSS + shadcn for components
- SWR / React Query for client-side fetching after initial SSR
- Clerk for auth

---

## 7. MVP Flow

1. Staff logs in → sees student list (SSR)
2. Staff can register a new student → submits form → hits `POST /api/students`
3. Staff can click a student → sees details (client-side fetch)
4. Admin logs in → sees same list + more info
5. Admin can edit/delete students if needed

**Optional MVP Extras:**

- Pagination for students
- Filter by department
- Timestamps (`createdAt`, `updatedAt`)
- Simple dashboard stats (count of students per department)
