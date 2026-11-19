-- Tags insensibles à la casse en base : l'index unique refuse « fantasy » si « Fantasy » existe
CREATE EXTENSION IF NOT EXISTS citext;

-- AlterTable
ALTER TABLE "tags" ALTER COLUMN "name" SET DATA TYPE CITEXT;
