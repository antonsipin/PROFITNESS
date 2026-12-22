CREATE TYPE "UserRole" AS ENUM ('athlete', 'trainer', 'administrator');

ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'athlete';
