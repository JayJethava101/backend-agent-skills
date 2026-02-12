# TypeORM Entity Patterns

## Base Entity (Optional Reusable Base)

If the project uses a shared base entity, define it under `src/common/entities/`:

```typescript
import {
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

export abstract class BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @CreateDateColumn({ type: "timestampz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestampz" })
  updatedAt: Date;

  @DeleteDateColumn({ type: "timestampz" }) // Enables soft delete
  deletedAt: Date;
}
```

## Feature Entity

```typescript
import { Entity, Column } from "typeorm";
import { BaseEntity } from "../../common/entities/base.entity";

@Index("idx_product_created_at") // Defining index on createdAt is required for better perfomance as it is used as default sorting & in pagination
@Entity("products")
export class Product extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number | string) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  price: number;

  @Column({ type: "boolean", default: true })
  isActive: boolean;
}
```

## Column Types

| Type          | Options                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| string        | `{ type: 'varchar', length: 255 }`                                                                            |
| string (long) | `{ type: 'text' }`                                                                                            |
| number        | `{ type: 'int' }`                                                                                             |
| decimal       | `{ type: 'decimal', precision: 10, scale: 2, transformer: { to: v=>v, from: (v:string)=>parseFloat(v) } }` ⚠️ |
| boolean       | `{ type: 'boolean', default: false }`                                                                         |
| Date          | `{ type: 'timestamp', nullable: true }`                                                                       |
| enum          | `{ type: 'enum', enum: MyEnum, default: MyEnum.X }`                                                           |

⚠️ Decimal requires transformer (drivers return strings)

## Relations

### ManyToOne / OneToMany

```typescript
// product.entity.ts
import { ManyToOne, JoinColumn } from "typeorm";
import { Category } from "../../category/entities/category.entity";

@Entity("products")
export class Product extends BaseEntity {
  @Column()
  categoryId: string;

  @ManyToOne(() => Category, (category) => category.products, {
    onDelete: "CASCADE", // Add this option by default
  })
  @JoinColumn({ name: "categoryId" })
  category: Category;
}

// category.entity.ts
import { OneToMany } from "typeorm";

@Entity("categories")
export class Category extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @OneToMany(() => Product, (product) => product.category)
  products: Product[];
}
```

### ManyToMany

```typescript
import { ManyToMany, JoinTable } from "typeorm";

@Entity()
export class Student extends BaseEntity {
  @ManyToMany(() => Course, (course) => course.students)
  @JoinTable() // ← This side "owns" the relation
  courses: Course[];
}

@Entity()
export class Course extends BaseEntity {
  @ManyToMany(() => Student, (student) => student.courses)
  students: Student[];
}
```

### Relation option - nullable

Recommendation: Match your domain model

- true: Relationship is optional
- false: Relationship is required (enforces data integrity at database level)
- Always align with your database schema and business requirements
- PostgreSQL: Creates NOT NULL constraint when false

```typescript
// Every order must have a customer
@ManyToOne(() => Customer, customer => customer.orders, { nullable: false })
customer: Customer;

// Post might not have a category
@ManyToOne(() => Category, cat => cat.posts, { nullable: true })
category: Category;
```

### Cascading Soft Delete (Important)

Whenever you create an entity that is a child of another entit, always include that child entity in the relations: [] option of the parent’s softDelete method. This will ensure that when the parent record is deleted (soft) the related child recordas are also deleted to ensure the consistency of the database.

## External Refferences

- **ManyToOne / OneToMany** https://typeorm.io/docs/relations/relations#joincolumn-options
- **ManyToMany** https://typeorm.io/docs/relations/relations#jointable-options
- **Indices** https://typeorm.io/docs/advanced-topics/indices/
- **Embedded Entities** https://typeorm.io/docs/entity/embedded-entities
- **Relations faq** https://typeorm.io/docs/relations/relations-faq
