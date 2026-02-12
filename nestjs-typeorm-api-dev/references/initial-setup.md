# Initial Project Setup (One-Time)

Before generating the first module in a new NestJS project, ensure the required packages and common utilities are in place.

## Required Dependencies

Install these packages if not already present:

```bash
npm install @nestjs/typeorm typeorm @nestjs/swagger swagger-ui-express class-validator class-transformer @nestjs/mapped-types
```

## Copy Common Utilities

Copy the shared utilities from this skill's `assets/common/` directory into the project's `src/common/` directory. These files are reused by all feature modules:

| Source asset (from skill)                      | Target in project                               |
| ---------------------------------------------- | ----------------------------------------------- |
| `assets/common/entities/base.entity.ts`        | `src/common/entities/base.entity.ts`           |
| `assets/common/dto/pagination-query.dto.ts`    | `src/common/dto/pagination-query.dto.ts`       |
| `assets/common/dto/paginated-response.dto.ts`  | `src/common/dto/paginated-response.dto.ts`     |
| `assets/common/utils/build-paginated-query.util.ts` | `src/common/utils/build-paginated-query.util.ts` |

**Skip this step** if these files already exist in the project.

For detailed documentation on these pagination utilities, see [pagination-setup.md](pagination-setup.md).

## Enable Global Validation

In `src/main.ts`, add the global validation pipe before starting the server:

```typescript
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ... Swagger setup, etc.
  await app.listen(3000);
}
```

## Configure Swagger

Add Swagger configuration in `src/main.ts` (see [swagger-setup.md](swagger-setup.md) for full details):

```typescript
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const config = new DocumentBuilder()
  .setTitle('API Documentation')
  .setDescription('REST API documentation')
  .setVersion('1.0')
  .addBearerAuth()
  .build();

const document = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api/docs', app, document);
```

Swagger UI will be available at `http://localhost:3000/api/docs`.

## TypeORM Configuration

Ensure `TypeOrmModule.forRoot()` is configured in `src/app.module.ts`:

```typescript
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres', // or 'mysql', 'sqlite', etc.
      host: 'localhost',
      port: 5432,
      username: 'user',
      password: 'password',
      database: 'mydb',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true, // disable in production
    }),
    // ... feature modules
  ],
})
export class AppModule {}
```

---

After completing this setup once, proceed to generating feature modules using the main workflow in SKILL.md.
