# Run postgres container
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