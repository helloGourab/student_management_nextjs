# Run postgres container

```bash
docker run -d \
--name my-postgres \
-e POSTGRES_USER=myuser \
-e POSTGRES_PASSWORD=mypassword \
-e POSTGRES_DB=mydb \
-p 5432:5432 \
-v /home/gourab/postgres_data:/var/lib/postgresql/data \
postgres:13-trixie


docker start my-postgres


psql "postgresql://myuser:mypassword@localhost:5432/mydb"

```

## admin endpoint

- POST /admin/students → Create a student (Clerk + Postgres) with a transaction, rolls back Clerk if DB fails.

- GET /admin/students → List all students with user info + department.

- GET /admin/students/:id → Fetch single student profile.

- PUT /admin/students/:id → Update student profile and optionally update name in Clerk.

- DELETE /admin/students/:id → Delete student profile + base user + Clerk user in a transaction.

## student endpoint

- GET /api/v1/student/me -> see student details from db thats it
