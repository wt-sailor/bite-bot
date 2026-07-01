import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { UsersModule } from '../users/users.module';
import { ChatThread } from './entity/chat-thread.entity';
import { ChatMessageEntity } from './entity/chat-message.entity';
import { AiConfig } from '../users/entity/ai-config.entity';

@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([ChatThread, ChatMessageEntity, AiConfig]),
  ],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
