# DTO Patterns (class-validator + Swagger)

> **Note:** For new projects, enable gloabal validation first. See [initial-setup.md](initial-setup.md).

## CreateDto

Every field must have **both** a `class-validator` decorator and an `@ApiProperty` / `@ApiPropertyOptional` Swagger decorator.

```typescript
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateProductDto {
  @ApiProperty({ description: "Product name", example: "Widget" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    description: "Product description",
    example: "A useful widget",
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: "Price in dollars", example: 29.99 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiPropertyOptional({
    description: "Active status",
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
```

> **Decimal Fields:** When using `@IsNumber()` for decimal fields, ensure the corresponding entity column has a `transformer` to convert database driver strings to numbers. See [entity-patterns.md](entity-patterns.md#column-decorator-cheat-sheet) for the required transformer configuration.

## UpdateDto

Use `PartialType` from `@nestjs/swagger` so all Swagger metadata is inherited with fields made optional:

```typescript
import { PartialType } from "@nestjs/swagger";
import { CreateProductDto } from "./create-product.dto";

export class UpdateProductDto extends PartialType(CreateProductDto) {}
```

> **Important:** Import `PartialType` from `@nestjs/swagger`, NOT from `@nestjs/mapped-types`.
> The `@nestjs/swagger` version preserves `@ApiProperty` metadata on the derived DTO.

## Validator Decorator Quick-Reference

| Validation          | Decorator                                  |
| ------------------- | ------------------------------------------ |
| Required string     | `@IsString() @IsNotEmpty()`                |
| Optional string     | `@IsString() @IsOptional()`                |
| Max length          | `@MaxLength(255)`                          |
| Enum value          | `@IsEnum(MyEnum)`                          |
| Positive number     | `@IsNumber() @Min(0)`                      |
| Integer only        | `@IsInt()`                                 |
| Boolean             | `@IsBoolean()`                             |
| Email               | `@IsEmail()`                               |
| UUID                | `@IsUUID()`                                |
| Date (ISO string)   | `@IsDateString()`                          |
| Array of strings    | `@IsArray() @IsString({ each: true })`     |
| Nested object       | `@ValidateNested() @Type(() => NestedDto)` |
| Optional (any type) | `@IsOptional()`                            |

## Swagger Decorator Quick-Reference

| Purpose        | Decorator                                               |
| -------------- | ------------------------------------------------------- |
| Required field | `@ApiProperty({ description, example })`                |
| Optional field | `@ApiPropertyOptional({ description, example })`        |
| Enum field     | `@ApiProperty({ enum: MyEnum, example: MyEnum.X })`     |
| Array field    | `@ApiProperty({ type: [String], example: ['a', 'b'] })` |
| Nested object  | `@ApiProperty({ type: NestedDto })`                     |
