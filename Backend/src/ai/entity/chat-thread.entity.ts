import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entity/user.entity';
import { ChatMessageEntity } from './chat-message.entity';

@Entity()
export class ChatThread {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  title!: string;

  @ManyToOne(() => User, { eager: false, onDelete: 'CASCADE' })
  user!: User;

  @OneToMany(() => ChatMessageEntity, (message) => message.thread, { cascade: true })
  messages!: ChatMessageEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
