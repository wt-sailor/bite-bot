import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { ChatThread } from './chat-thread.entity';

@Entity()
export class ChatMessageEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  role!: 'user' | 'assistant';

  @Column('text')
  content!: string;

  @ManyToOne(() => ChatThread, (thread) => thread.messages, { onDelete: 'CASCADE' })
  thread!: ChatThread;

  @CreateDateColumn()
  createdAt!: Date;
}
