# Using Pagination in Feature Modules

**Prerequisite:** For new projects, ensure pagination utilities are set up first. See [pagination-setup.md](pagination-setup.md).

---

## 1. Feature-Specific QueryDto

Extend `PaginationQueryDto` to add feature-specific filters:

```typescript
import { IsOptional, IsBoolean } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { PaginationQueryDto } from "../../../common/dto/pagination-query.dto";

export class ProductQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: "Filter by active status",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
```

---

## 2. Service findAll Implementation

Use the `buildPaginatedQuery` utility in your service:

```typescript
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Product } from "./entities/product.entity";
import { ProductQueryDto } from "./dto/product-query.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { buildPaginatedQuery } from "../../common/utils/build-paginated-query.util";

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async findAll(
    queryDto: ProductQueryDto,
  ): Promise<PaginatedResponseDto<Product>> {
    // Build paginated query with search across name and description columns
    return buildPaginatedQuery<Product>(this.productRepository, queryDto, {
      searchableColumns: ["name", "description"],
      // sortableColumns defines allowed columns for sorting (prevents SQL injection)
      sortableColumns: ["id", "name", "price", "createdAt", "updatedAt"],
      dateColumn: "createdAt",
      relations: ["category"],
    });
  }
}
```

> **⚠️ Performance Best Practice:**  
> Always define database indexes on the columns used in `sortableColumns` to ensure efficient sorting operations, especially on large datasets.

---

## 3. Controller Endpoint

```typescript
import { Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { ProductService } from "./product.service";
import { ProductQueryDto } from "./dto/product-query.dto";

@ApiTags("Products")
@Controller("products")
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({ summary: "Get all products (paginated)" })
  @ApiOkResponse({ description: "Paginated list of products" })
  async findAll(@Query() queryDto: ProductQueryDto) {
    const result = await this.productService.findAll(queryDto);
    return {
      success: true,
      message: "Products retrieved successfully",
      ...result,
    };
  }
}
```

---

## 4. API Usage Examples

### Basic pagination

```
GET /products?page=1&limit=10
```

### Sorting

```
GET /products?sortBy=name&sortOrder=ASC
```

### Text search

```
GET /products?search=widget
```

### Date range filtering

```
GET /products?startDate=2025-01-01&endDate=2025-12-31
```

### Combined query

```
GET /products?page=2&limit=20&sortBy=createdAt&sortOrder=DESC&search=laptop&startDate=2025-01-01
```

---

## 5. Search Performance & Limitations

**Current implementation uses `ILIKE` with leading wildcards (`%search%`):**

- ✅ Works well for small to medium datasets
- ❌ PostgreSQL-specific (not compatible with MySQL/MariaDB)
- ❌ Leading wildcards bypass B-tree indexes, causing full table scans at scale

**For production systems with large datasets, consider:**

**PostgreSQL:**

- Use PostgreSQL **Full Text Search** with `tsvector` and `tsquery`
- Or create **GIN indexes** on `ILIKE` columns: `CREATE INDEX idx_name_gin ON products USING gin(name gin_trgm_ops);`
  - Requires the `pg_trgm` extension: `CREATE EXTENSION pg_trgm;`

**MySQL/MariaDB:**

- Use **FULLTEXT indexes** instead of LIKE wildcards
- Create fulltext index: `ALTER TABLE products ADD FULLTEXT INDEX ft_name (name, description);`
- Query with: `MATCH(name, description) AGAINST('search term' IN BOOLEAN MODE)`

---

## 6. Response Format

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": "uuid-1",
      "name": "Product 1",
      "description": "Description here",
      "price": 99.99,
      "createdAt": "2025-01-15T10:30:00Z",
      "updatedAt": "2025-01-15T10:30:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 100,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

---

## 7. Handling Additional Feature-Specific Filters

When your QueryDto has extra filters (e.g., `isActive`), you can handle them in two ways:

### Option A: Apply filters manually before calling the utility

```typescript
async findAll(queryDto: ProductQueryDto): Promise<PaginatedResponseDto<Product>> {
  const qb = this.productRepository.createQueryBuilder('product');

  // Apply feature-specific filters
  if (queryDto.isActive !== undefined) {
    qb.andWhere('product.isActive = :isActive', { isActive: queryDto.isActive });
  }

  // Then use buildPaginatedQuery (requires modification to accept existing QB)
  // For now, handle pagination manually or modify the utility
}
```

### Option B: Extend the utility

For complex cases, consider extending the `buildPaginatedQuery` utility to accept an optional `whereCallback`:

```typescript
// In build-paginated-query.util.ts - add to PaginationOptions:
export interface PaginationOptions {
  searchableColumns?: string[];
  dateColumn?: string;
  relations?: string[];
  whereCallback?: (qb: SelectQueryBuilder<any>, alias: string) => void;
}

// Then in the utility function, after joining relations:
if (options.whereCallback) {
  options.whereCallback(qb, alias);
}
```

Then use it:

```typescript
async findAll(queryDto: ProductQueryDto): Promise<PaginatedResponseDto<Product>> {
  return buildPaginatedQuery<Product>(this.productRepository, queryDto, {
    searchableColumns: ['name', 'description'],
    whereCallback: (qb, alias) => {
      if (queryDto.isActive !== undefined) {
        qb.andWhere(`${alias}.isActive = :isActive`, { isActive: queryDto.isActive });
      }
    },
  });
}
```
