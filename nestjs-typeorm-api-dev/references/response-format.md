# API Response Format

## Standard Response Shape

All API responses follow this consistent structure:

### Single record

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": { "id": "uuid", "name": "Widget", ... }
}
```

### Multiple records (paginated)

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 57,
    "totalPages": 6,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### Error

```json
{
  "success": false,
  "message": "Product not found",
  "error": "Not Found",
  "statusCode": 404
}
```

## Controller Response Examples

```typescript
// CREATE
@Post()
async create(@Body() dto: CreateProductDto) {
  const data = await this.productService.create(dto);
  return { success: true, message: 'Product created successfully', data };
}

// FIND ALL (paginated)
@Get()
async findAll(@Query() queryDto: ProductQueryDto) {
  const result = await this.productService.findAll(queryDto);
  return { success: true, message: 'Products retrieved successfully', ...result };
}

// FIND ONE
@Get(':id')
async findOne(@Param('id', ParseUUIDPipe) id: string) {
  const data = await this.productService.findOne(id);
  return { success: true, message: 'Product retrieved successfully', data };
}

// UPDATE
@Put(':id')
async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto) {
  const data = await this.productService.update(id, dto);
  return { success: true, message: 'Product updated successfully', data };
}

// DELETE
@Delete(':id')
async remove(@Param('id', ParseUUIDPipe) id: string) {
  await this.productService.remove(id);
  return { success: true, message: 'Product deleted successfully' };
}
```

## Message Convention

Messages follow the pattern: `<Entity> <action> successfully`

| Action     | Message                               |
| ---------- | ------------------------------------- |
| Create     | `Product created successfully`        |
| Find all   | `Products retrieved successfully`     |
| Find one   | `Product retrieved successfully`      |
| Update     | `Product updated successfully`        |
| Delete     | `Product deleted successfully`        |

Use the **singular** entity name for single-record operations and **plural** for list operations.
