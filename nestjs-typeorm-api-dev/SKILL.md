---
name: nestjs-typeorm-api-dev
description: Generate NestJS REST API modules with TypeORM and Swagger. Use when creating CRUD endpoints, new NestJS feature modules, REST APIs, or generating controllers/services/entities/DTOs in a NestJS + TypeORM project. Covers entity definition, DTO validation, Swagger documentation, server-side pagination/sorting/searching/filtering, and consistent response formatting.
---

# NestJS API Development (TypeORM + Swagger)

Generate complete, production-ready NestJS CRUD modules following a standard modular architecture.

## First-Time Setup

For new projects, complete the initial setup first: read [references/initial-setup.md](references/initial-setup.md) for dependency installation, common utilities setup, global validation, Swagger configuration, and TypeORM setup. Skip if the project is already configured.

## Module Generation Workflow

To generate a new CRUD module for entity `<Entity>` (e.g., `Product`, `Order`, `User`):

### Step 1 — Create folder structure

```
src/modules/<entity>/
├── <entity>.module.ts
├── <entity>.controller.ts
├── <entity>.service.ts
├── dto/
│   ├── create-<entity>.dto.ts
│   ├── update-<entity>.dto.ts
│   └── <entity>-query.dto.ts
└── entities/
    └── <entity>.entity.ts
```

Use `assets/module-template/` as a reference. Replace `product`/`Product` with the target entity name.
For module structure conventions and naming rules, read [references/module-structure.md](references/module-structure.md).

### Step 2 — Define the entity

1. Create the entity class extending `BaseEntity` (from `src/common/entities/base.entity.ts`)
2. Decorate with `@Entity('<table_name>')` using plural snake_case table name
3. Add `@Column()` decorators with explicit `type` for each field

For entity patterns, column types, and relations, read [references/entity-patterns.md](references/entity-patterns.md).
For soft-delete setup and cascading soft deletes, read [references/soft-delete.md](references/soft-delete.md).

### Step 3 — Define DTOs

1. **CreateDto** — Every field has BOTH a `class-validator` decorator AND an `@ApiProperty`/`@ApiPropertyOptional` Swagger decorator
2. **UpdateDto** — Extend via `PartialType(CreateDto)` imported from `@nestjs/swagger`
3. **QueryDto** — Extend `PaginationQueryDto` from `src/common/dto/pagination-query.dto.ts`; add feature-specific filter fields

For DTO patterns, validator decorators, and Swagger field decorators, read [references/dto-patterns.md](references/dto-patterns.md).

### Step 4 — Implement the service

1. Inject the TypeORM repository via `@InjectRepository(Entity)`
2. Declare **explicit return types** on every method (e.g., `Promise<Product>`, `Promise<PaginatedResponseDto<Product>>`)
3. Add **descriptive comments** to every method explaining the business logic
4. Use `buildPaginatedQuery()` from `src/common/utils/build-paginated-query.util.ts` for the `findAll` method — pass searchable columns, date column, and relations
5. Throw `NotFoundException` when a record is not found in `findOne`, `update`, and `remove`

Service method signatures to implement:

```
create(dto: CreateEntityDto): Promise<Entity>
findAll(queryDto: EntityQueryDto): Promise<PaginatedResponseDto<Entity>>
findOne(id: string): Promise<Entity>
update(id: string, dto: UpdateEntityDto): Promise<Entity>
remove(id: string): Promise<void>
```

### Step 5 — Implement the controller

1. Add `@ApiTags('<Entities>')` at the class level
2. Add `@ApiOperation({ summary })` to every handler
3. Add appropriate `@ApiResponse` decorators (`@ApiCreatedResponse`, `@ApiOkResponse`, `@ApiNotFoundResponse`, `@ApiBadRequestResponse`)
4. Use `@ParseUUIDPipe` for ID parameters
5. Return responses in the standard format: `{ success: true, message: '<Entity> <action> successfully', data }`
6. For paginated list endpoints, spread the result: `{ success: true, message: '...', ...result }`

For Swagger setup and all decorator usage, read [references/swagger-setup.md](references/swagger-setup.md).
For response format conventions, read [references/response-format.md](references/response-format.md).

### Step 6 — Register the module

1. Create the module file with `TypeOrmModule.forFeature([Entity])` in imports
2. Register controllers and providers
3. Export the service if other modules depend on it
4. Import the new module in `AppModule`

## Key Rules

- **DTOs**: Every field → validator decorator + Swagger decorator. No exceptions.
- **UpdateDto**: Always `extends PartialType(CreateDto)` from `@nestjs/swagger`.
- **Service comments**: Every method has a JSDoc-style comment explaining the business logic.
- **Service return types**: Always explicitly declared.
- **Pagination**: Use the standalone `buildPaginatedQuery()` utility for all list endpoints. Read [references/pagination-usage.md](references/pagination-usage.md) for the full API.
- **Response format**: `{ success, message, data }` for single records; `{ success, message, data, meta }` for paginated lists.
- **Controller route**: Plural kebab-case (e.g., `@Controller('order-items')`).
- **Error handling**: Throw `NotFoundException` for missing records; the global `ValidationPipe` handles DTO validation errors.
- **QueryBuilder**: Use TypeORM's QueryBuilder for any get queries, complex queries, and joins.
- **Soft deletes**: Use TypeORM's soft delete features by default, read [references/soft-delete.md](references/soft-delete.md) for cascading soft deletes.

## External References

- **Handling null and undefined values in where conditions:** https://typeorm.io/docs/data-source/null-and-undefined-handling#default-behavior
- **Performance optimization:** https://typeorm.io/docs/advanced-topics/performance-optimizing
- **Transactions:** https://typeorm.io/docs/advanced-topics/transactions
