# Rollin Paris

Application d'organisation de parties de jeux de rôle, avec deux modules :

- **Events** — organisation de parties entre joueurs dans des lieux publics
- **Dashboard de campagnes** — gestion des joueurs, personnages et infos de campagne

## Stack

- Backend : [NestJS](https://nestjs.com/) (`apps/api`)
- Frontend : [Next.js](https://nextjs.org/) (`apps/web`)
- Base de données : PostgreSQL + [Prisma](https://www.prisma.io/) (`apps/api/prisma`)

## Structure

```
apps/
  backend/   # API NestJS + schéma Prisma
  frontend/   # Frontend Next.js
```

## Démarrage

```bash
# 1. Installer les dépendances (racine + workspaces)
npm install

# 2. Démarrer Postgres en local
docker compose up -d

# 3. Copier les fichiers d'env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.local.example apps/web/.env.local

# 4. Appliquer le schéma de base de données
npm run prisma:migrate

# 5. Lancer l'API et le frontend en parallèle
npm run dev
```

- API : http://localhost:3001
- Frontend : http://localhost:3000
