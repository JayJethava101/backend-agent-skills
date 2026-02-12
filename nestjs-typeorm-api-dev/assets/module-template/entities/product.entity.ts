import { Entity, Column } from "typeorm";
import { BaseEntity } from "../../../common/entities/base.entity";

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
