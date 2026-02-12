import { Repository, SelectQueryBuilder, Brackets } from "typeorm";
import { BadRequestException } from "@nestjs/common";
import { PaginationQueryDto } from "../dto/pagination-query.dto";
import {
  PaginatedResponseDto,
  PaginationMeta,
} from "../dto/paginated-response.dto";

export interface PaginationOptions {
  /** Columns to search against when `search` param is provided */
  searchableColumns?: string[];
  /** Column used for date-range filtering (default: 'createdAt') */
  dateColumn?: string;
  /** Relations to left-join and select */
  relations?: string[];
  /**
   * Columns allowed for sorting via the `sortBy` parameter.
   */
  sortableColumns?: string[];
}

/**
 * Build a paginated, sorted, searchable, and date-filtered query.
 *
 * @param repository  - TypeORM repository for the target entity
 * @param queryDto    - Validated pagination/filter query parameters
 * @param options     - Additional options (searchable columns, date column, relations, sortable columns)
 * @returns           - Paginated response containing data array and pagination meta
 * @throws BadRequestException if sortBy is not in sortableColumns whitelist (when sortableColumns is defined) or if sortBy is provided but sortableColumns is not defined.
 */
export async function buildPaginatedQuery<T extends Record<string, any>>(
  repository: Repository<T>,
  queryDto: PaginationQueryDto,
  options: PaginationOptions = {},
): Promise<PaginatedResponseDto<T>> {
  const {
    page = 1,
    limit = 10,
    sortBy = "createdAt",
    sortOrder = "DESC",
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
  // NOTE: ILIKE is PostgreSQL-specific. For MySQL/MariaDB compatibility, use LIKE.
  // WARNING: Leading wildcards (%) bypass B-tree indexes. For production search at scale,
  // consider:
  //   - PostgreSQL: GIN indexes or Full Text Search (tsvector)
  //   - MySQL: FULLTEXT indexes
  if (search && options.searchableColumns?.length) {
    qb.andWhere(
      new Brackets((sub) => {
        for (const col of options.searchableColumns!) {
          sub.orWhere(`${alias}.${col} ILIKE :search`, {
            search: `%${search}%`,
          });
        }
      }),
    );
  }

  // ── Date range filtering ───────────────────────────────────────
  const dateCol = options.dateColumn ?? "createdAt";
  if (startDate) {
    qb.andWhere(`${alias}.${dateCol} >= :startDate`, { startDate });
  }
  if (endDate) {
    qb.andWhere(`${alias}.${dateCol} <= :endDate`, { endDate });
  }

  if (sortBy) {
    if (!options?.sortableColumns?.length)
      throw new BadRequestException(
        `Sorting by "${sortBy}" is not allowed. No sortable columns defined in options.`,
      );
    else if (
      options?.sortableColumns &&
      !options.sortableColumns.includes(sortBy)
    )
      throw new BadRequestException(
        `Invalid sort column "${sortBy}". Allowed columns: ${options.sortableColumns.join(", ")}`,
      );

    // ── Sorting ────────────────────────────────────────────────────
    qb.orderBy(`${alias}.${sortBy}`, sortOrder);
  }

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
