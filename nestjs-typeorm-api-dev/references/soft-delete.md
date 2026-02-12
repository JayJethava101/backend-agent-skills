# Soft Delete in TypeORM

## Overview

Soft delete allows you to mark records as "deleted" without actually removing them from the database. TypeORM provides built-in support through `@DeleteDateColumn()`.

## Repository Methods

```typescript
// Soft delete (sets deletedAt to current timestamp)
await repository.softDelete(id);
await repository.softRemove(entity);

// Restore soft-deleted record
await repository.restore(id);
await repository.recover(entity);

// Permanently delete (ignores soft-delete)
await repository.delete(id);
await repository.remove(entity);
```

## Cascading Soft Deletes

Set `cascade: true` or `cascade: ["soft-remove"]` in your entity relation to enable cascading soft deletes. This requires `@DeleteDateColumn()` on both entities.

```typescript
@OneToMany(() => Child, child => child.parent, { cascade: ["soft-remove"] })
children: Child[];
```

Calling `repository.softRemove(parent)` will then soft-delete loaded children automatically.

### Example: Parent-Child Cascade

```typescript
// parent.entity.ts
@Entity("parents")
export class Parent extends BaseEntity {
  @Column()
  name: string;

  @OneToMany(() => Child, (child) => child.parent, { cascade: ["soft-remove"] })
  children: Child[];
}

// child.entity.ts
@Entity("children")
export class Child extends BaseEntity {
  @Column()
  name: string;

  @ManyToOne(() => Parent, (parent) => parent.children)
  parent: Parent;
}
```

```typescript
// In your service
const parent = await this.repository.findOne({
  where: { id },
  relations: ["children"], // Must load children for cascade to work
});

await this.repository.softRemove(parent);
// Both parent and all children will be soft-deleted
```

## Query Behavior

By default, TypeORM automatically excludes soft-deleted records from all queries:

```typescript
// Only returns non-deleted records
await repository.find();
await repository.findOne({ where: { id } });
```

To include soft-deleted records:

```typescript
// Using withDeleted option
await repository.find({ withDeleted: true });

// Using QueryBuilder
await repository.createQueryBuilder("entity").withDeleted().getMany();
```

To query **only** soft-deleted records:

```typescript
await repository
  .createQueryBuilder("entity")
  .withDeleted()
  .where("entity.deletedAt IS NOT NULL")
  .getMany();
```

## Service Implementation Pattern

```typescript
async softDeleteUser(id: string): Promise<void> {
  const user = await this.repository.findOne({ where: { id },
    relations: ["children"],  // Load children
  });
  if (!user) {
    throw new NotFoundException(`User with ID ${id} not found`);
  }
  await this.repository.softRemove(user); // Soft delete user + loaded children
}

async restoreUser(id: string): Promise<Entity> {
 const user = await repo.findOne({
  where: { id},
  relations: ["children"],  // Load children
  withDeleted: true         // Include soft-deleted
});

if (!user) {
    throw new NotFoundException(`User with ID ${id} not found`);
  }
  await repo.recover(user);  // Restores user + loaded children
}
```

## Important Notes

- Soft-deleted records still count towards unique constraints
- Foreign key constraints still apply to soft-deleted records
- Cascade soft-delete only works with `softRemove()`, not `softDelete()`
- Relations must be loaded for cascade to work
