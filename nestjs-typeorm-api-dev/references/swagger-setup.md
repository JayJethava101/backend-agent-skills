# Swagger (OpenAPI) Decorators

> **Note:** For new projects, configure swagger first. See [initial-setup.md](initial-setup.md).

## Controller Decorators

```typescript
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from "@nestjs/swagger";

@ApiTags("Products") // groups endpoints in Swagger UI
@ApiBearerAuth() // indicates bearer auth (if applicable)
@Controller("products")
export class ProductController {
  @Post()
  @ApiOperation({ summary: "Create a new product" })
  @ApiCreatedResponse({ description: "Product created successfully" })
  @ApiBadRequestResponse({ description: "Validation failed" })
  async create(@Body() createProductDto: CreateProductDto) {
    /* ... */
  }

  @Get()
  @ApiOperation({ summary: "Get all products (paginated)" })
  @ApiOkResponse({ description: "Products retrieved successfully" })
  async findAll(@Query() queryDto: ProductQueryDto) {
    /* ... */
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a product by ID" })
  @ApiParam({ name: "id", description: "Product UUID" })
  @ApiOkResponse({ description: "Product retrieved successfully" })
  @ApiNotFoundResponse({ description: "Product not found" })
  async findOne(@Param("id", ParseUUIDPipe) id: string) {
    /* ... */
  }

  @Put(":id")
  @ApiOperation({ summary: "Update a product" })
  @ApiParam({ name: "id", description: "Product UUID" })
  @ApiOkResponse({ description: "Product updated successfully" })
  @ApiNotFoundResponse({ description: "Product not found" })
  @ApiBadRequestResponse({ description: "Validation failed" })
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    /* ... */
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a product" })
  @ApiParam({ name: "id", description: "Product UUID" })
  @ApiOkResponse({ description: "Product deleted successfully" })
  @ApiNotFoundResponse({ description: "Product not found" })
  async remove(@Param("id", ParseUUIDPipe) id: string) {
    /* ... */
  }
}
```

## DTO Decorators

See [dto-patterns.md](dto-patterns.md) for full DTO examples with `@ApiProperty` and
`@ApiPropertyOptional`. Key rule: every DTO field MUST have a Swagger decorator.

## Swagger Decorator Cheat-Sheet

| Decorator                    | Where        | Purpose                             |
| ---------------------------- | ------------ | ----------------------------------- |
| `@ApiTags('Name')`           | Class        | Group endpoints under a tag         |
| `@ApiOperation({})`          | Method       | Summary/description for an endpoint |
| `@ApiOkResponse({})`         | Method       | Describe 200 response               |
| `@ApiCreatedResponse({})`    | Method       | Describe 201 response               |
| `@ApiNotFoundResponse({})`   | Method       | Describe 404 response               |
| `@ApiBadRequestResponse({})` | Method       | Describe 400 response               |
| `@ApiParam({})`              | Method       | Document a path parameter           |
| `@ApiQuery({})`              | Method       | Document a query parameter          |
| `@ApiBearerAuth()`           | Class/Method | Indicate bearer token auth          |
| `@ApiProperty({})`           | Property     | Document a required DTO field       |
| `@ApiPropertyOptional({})`   | Property     | Document an optional DTO field      |
