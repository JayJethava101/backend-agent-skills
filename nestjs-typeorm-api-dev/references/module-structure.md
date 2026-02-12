# NestJS Module Structure

## Standard Folder Layout

Every feature module follows this structure:

```
src/
├── app.module.ts
├── main.ts
├── common/                          # Shared utilities (pagination, response, etc.)
│   ├── dto/
│   │   ├── pagination-query.dto.ts
│   │   └── paginated-response.dto.ts
│   └── utils/
│       └── build-paginated-query.util.ts
│
└── modules/
    └── <feature>/                   # e.g., products, users, orders
        ├── <feature>.module.ts
        ├── <feature>.controller.ts
        ├── <feature>.service.ts
        ├── dto/
        │   ├── create-<feature>.dto.ts
        │   ├── update-<feature>.dto.ts
        │   └── <feature>-query.dto.ts   # (optional: extends PaginationQueryDto)
        └── entities/
            └── <feature>.entity.ts
```

## Naming Conventions

| Item              | Convention                            | Example                    |
| ----------------- | ------------------------------------- | -------------------------- |
| Module folder     | `kebab-case`, singular                | `product/`                 |
| Module class      | `PascalCase` + `Module`              | `ProductModule`            |
| Controller class  | `PascalCase` + `Controller`          | `ProductController`        |
| Service class     | `PascalCase` + `Service`             | `ProductService`           |
| Entity class      | `PascalCase` (singular)              | `Product`                  |
| Entity file       | `kebab-case.entity.ts`               | `product.entity.ts`        |
| Create DTO        | `Create` + `PascalCase` + `Dto`      | `CreateProductDto`         |
| Update DTO        | `Update` + `PascalCase` + `Dto`      | `UpdateProductDto`         |
| Query DTO         | `PascalCase` + `QueryDto`            | `ProductQueryDto`          |
| Controller route  | `kebab-case`, **plural**             | `@Controller('products')`  |

## Module Registration

### Feature Module

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

@Module({
  imports: [TypeOrmModule.forFeature([Product])],
  controllers: [ProductController],
  providers: [ProductService],
  exports: [ProductService],  // export only if other modules need it
})
export class ProductModule {}
```

### Register in AppModule

```typescript
import { ProductModule } from './modules/product/product.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({ /* ... */ }),
    ProductModule,
  ],
})
export class AppModule {}
```
