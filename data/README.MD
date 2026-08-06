при использовании в докере
postgresql://postgres:mysecretpassword@localhost:5432/tms_test

#### Как запустить pgAdmin:

**Инструкция по подключению:**

1.  **Запустите** `docker-compose.yml` командой: `docker-compose up -d` .
2.  **Откройте** в браузере адрес: `http://localhost:5050` .
3.  **Войдите** в pgAdmin, используя email `admin@admin.com` и пароль `admin123` .
4.  **Добавьте новый сервер**: Нажмите "Add New Server".
    - Во вкладке **General**: введите любое имя, например, `TMS Test DB`.
    - Во вкладке **Connection**:
      - **Host name/address**: `postgres` (это имя вашего сервиса БД, а не `localhost`! )
      - **Port**: `5432`
      - **Maintenance database**: `tms_test`
      - **Username**: `postgres`
      - **Password**: `mysecretpassword`
    - Нажмите **Save**.
