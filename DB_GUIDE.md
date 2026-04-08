# Database Management Guide

This project separates database schema management and dummy data seeding to ensure data consistency during development.

## 1. Reset Database (Tables only)
Run this command to drop all existing tables and recreate them from scratch.
```bash
npm run db:setup
```

## 2. User Registration
Open the application in your browser and log in using your preferred provider (e.g., Google). This ensures a record for your account is created in the `users` table.

## 3. Seed Dummy Data
Once you are logged in, run this command to populate the database with dummy data linked to your current account.
```bash
npm run db:seed
```

---
**Note:** Seeding will automatically find the most recently registered user and link the dummy patents and check-ins to that user.

<!-- DO $$ DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
END $$; -->