# Pagination Setup (DTOs & Utility)

This file covers the one-time setup for pagination, sorting, searching, and date-range filtering support.

---

## 1. PaginationQueryDto (shared base)

Place in `src/common/dto/pagination-query.dto.ts`:

```typescript
import { IsOptional, IsInt, Min, IsString, IsDateString, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Page number (1-based)', example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 10, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'Column to sort by', example: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'DESC';

  @ApiPropertyOptional({ description: 'Search keyword', example: 'widget' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter start date (ISO 8601)', example: '2025-01-01' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Filter end date (ISO 8601)', example: '2025-12-31' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
```

---

## 2. PaginatedResponseDto (generic response wrapper)

Place in `src/common/dto/paginated-response.dto.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class PaginationMeta {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 100 })
  totalItems: number;

  @ApiProperty({ example: 10 })
  totalPages: number;

  @ApiProperty({ example: true })
  hasNextPage: boolean;

  @ApiProperty({ example: false })
  hasPreviousPage: boolean;
}

export class PaginatedResponseDto<T> {
  data: T[];
  meta: PaginationMeta;
}
```

---

## 3. Generic Query Builder Utility (Standalone Function)

Place in `src/common/utils/build-paginated-query.util.ts`:

```typescript
import { Repository, SelectQueryBuilder, Brackets } from 'typeorm';
import { PaginationQueryDto } from '../dto/pagination-query.dto';
import { PaginatedResponseDto, PaginationMeta } from '../dto/paginated-response.dto';

export interface PaginationOptions {
  /** Columns to search against when `search` param is provided */
  searchableColumns?: string[];
  /** Column used for date-range filtering (default: 'createdAt') */
  dateColumn?: string;
  /** Relations to left-join and select */
  relations?: string[];
}

/**
 * Build a paginated, sorted, searchable, and date-filtered query.
 *
 * @param repository  - TypeORM repository for the target entity
 * @param queryDto    - Validated pagination/filter query parameters
 * @param options     - Additional options (searchable columns, date column, relations)
 * @returns           - Paginated response containing data array and pagination meta
 *
 * @example
 * ```typescript
 * const result = await buildPaginatedQuery(
 *   this.productRepository,
 *   queryDto,
 *   {
 *     searchableColumns: ['name', 'description'],
 *     dateColumn: 'createdAt',
 *     relations: ['category'],
 *   },
 * );
 * ```
 */
export async function buildPaginatedQuery<T extends Record<string, any>>(
  repository: Repository<T>,
  queryDto: PaginationQueryDto,
  options: PaginationOptions = {},
): Promise<PaginatedResponseDto<T>> {
  const {
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'DESC',
    search,
    startDate,
    endDate,
  } = queryDto;

  const alias = repository.metadata.tableName;
  const qb: SelectQueryBuilder<T> = repository.createQueryBuilder(alias);

  // ── Join relations ─────────────────────────────────────────────
  if (options.relations?.length) {
    for (const relation of options.relations) {
      qb.leftJoinAndSelect(`${alias}.${relation}`, relation);
    }
  }

  // ── Text search across searchable columns ──────────────────────
  if (search && options.searchableColumns?.length) {
    qb.andWhere(
      new Brackets((sub) => {
        for (const col of options.searchableColumns) {
          sub.orWhere(`${alias}.${col} ILIKE :search`, {
            search: `%${search}%`,
          });
        }
      }),
    );
  }

  // ── Date range filtering ───────────────────────────────────────
  const dateCol = options.dateColumn ?? 'createdAt';
  if (startDate) {
    qb.andWhere(`${alias}.${dateCol} >= :startDate`, { startDate });
  }
  if (endDate) {
    qb.andWhere(`${alias}.${dateCol} <= :endDate`, { endDate });
  }

  // ── Sorting ────────────────────────────────────────────────────
  qb.orderBy(`${alias}.${sortBy}`, sortOrder);

  // ── Pagination ─────────────────────────────────────────────────
  const skip = (page - 1) * limit;
  qb.skip(skip).take(limit);

  // ── Execute ────────────────────────────────────────────────────
  const [data, totalItems] = await qb.getManyAndCount();

  const totalPages = Math.ceil(totalItems / limit);
  const meta: PaginationMeta = {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };

  return { data, meta };
}
```

---

**Note:** These files should be created once during initial project setup. For usage in feature modules, see [pagination-usage.md](pagination-usage.md).
