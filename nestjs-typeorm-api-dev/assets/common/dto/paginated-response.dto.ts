import { ApiProperty } from "@nestjs/swagger";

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
  @ApiProperty({ description: "Array of items", isArray: true })
  data: T[];

  @ApiProperty({ type: PaginationMeta, description: "Pagination metadata" })
  meta: PaginationMeta;
}
