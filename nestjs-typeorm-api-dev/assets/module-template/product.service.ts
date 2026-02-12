import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Product } from "./entities/product.entity";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { ProductQueryDto } from "./dto/product-query.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { buildPaginatedQuery } from "../../common/utils/build-paginated-query.util";

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  /**
   * Create a new product.
   * Accepts validated DTO, persists to database, and returns the saved entity.
   */
  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Build a new Product entity instance from the DTO fields
    const product = this.productRepository.create(createProductDto);

    // Persist the new product to the database
    return this.productRepository.save(product);
  }

  /**
   * Retrieve a paginated list of products.
   * Supports server-side pagination, sorting, text search, and date-range filtering.
   * Searches across 'name' and 'description' columns.
   */
  async findAll(
    queryDto: ProductQueryDto,
  ): Promise<PaginatedResponseDto<Product>> {
    // Delegate to the generic paginated query builder
    // 'name' and 'description' are the columns searchable via the `search` query param
    // 'sortableColumns' defines columns allowed via sortBy to prevent SQL injection
    return buildPaginatedQuery<Product>(this.productRepository, queryDto, {
      searchableColumns: ["name", "description"],
      sortableColumns: ["id", "name", "createdAt", "updatedAt"],
      dateColumn: "createdAt",
    });
  }

  /**
   * Retrieve a single product by its UUID.
   * Throws NotFoundException if the product does not exist.
   */
  async findOne(id: string): Promise<Product> {
    // Attempt to find the product by primary key
    const product = await this.productRepository.findOne({
      where: { id } as any,
    });

    // Throw a 404 error if the product is not found
    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }

    return product;
  }

  /**
   * Update an existing product by its UUID.
   * Merges the update DTO fields into the existing entity and persists changes.
   * Throws NotFoundException if the product does not exist.
   */
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    // First verify the product exists (throws NotFoundException if not)
    const product = await this.findOne(id);

    // Merge the update DTO fields into the existing product entity
    Object.assign(product, updateProductDto);

    // Persist the updated product to the database
    return this.productRepository.save(product);
  }

  /**
   * Delete a product by its UUID.
   * Throws NotFoundException if the product does not exist.
   */
  async remove(id: string): Promise<void> {
    // First verify the product exists (throws NotFoundException if not)
    const product = await this.findOne(id);

    // Remove the product from the database
    await this.productRepository.remove(product);
  }
}
