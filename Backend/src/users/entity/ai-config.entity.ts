import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity()
export class AiConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column()
  aiProvider!: string; // 'system' | 'custom'

  @Column({ nullable: true })
  aiApiKey?: string; // encrypted

  @Column({ nullable: true })
  aiBaseUrl?: string;

  @Column({ nullable: true })
  aiModel?: string;

  @Column({ default: false })
  isActive!: boolean;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user!: User;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
