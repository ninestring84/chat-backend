# COCOA API V1

## Description

cocoa api v1

## Project setup

```bash
# install dependencies
yarn --frozen-lockfile
```

## Compile and run the project

```bash
# development
yarn start:dev

# production mode
yarn start:prod
```

## prisma

```bash
yarn prisma db pull --schema src/modules/database/schema.prisma
yarn prisma generate --schema src/modules/database/schema.prisma
yarn prisma studio --schema src/modules/database/schema.prisma
```

### 마이그레이션

```bash
yarn prisma migrate dev --schema src/modules/database/schema.prisma --create-only
yarn prisma migrate dev --schema src/modules/database/schema.prisma
yarn prisma migrate deploy --schema src/modules/database/schema.prisma

# migrate reset is a development command and should never be used in a production environment.
yarn prisma migrate reset --schema src/modules/database/schema.prisma
```

## Development

```bash
docker compose -f docker-compose.db.yaml up -d
```

## Deployment

```bash
docker run -d -p 3030:3030 <이미지명>
# For development
act -W .github/workflows/dev.yml
# For production
act -W .github/workflows/prod.yml
```

## Stay in touch

- Backend - [ninestring](ninestring@purrsong.com)
