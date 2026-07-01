import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Recipe } from '../../recipes/entity/recipe.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  email!: string;

  @Column()
  password!: string;

  @Column({ nullable: true })
  name?: string;

  @Column({ default: 'system' })
  aiProvider!: string;

  @Column({ nullable: true })
  aiApiKey?: string;

  @Column({ nullable: true })
  aiBaseUrl?: string;

  @Column({ nullable: true })
  aiModel?: string;

  @Column({ nullable: true })
  dietaryPreference?: string;

  @OneToMany(() => Recipe, (recipe) => recipe.author)
  recipes!: Recipe[];
}
