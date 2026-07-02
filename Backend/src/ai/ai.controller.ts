import { Controller, Post, Body, UseGuards, Request, Get, Delete, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { SuggestRecipesDto, GenerateRecipeDto, ChatDto } from './dto/ai.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('AI')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('suggest')
  @ApiOperation({
    summary: 'Suggest recipes based on ingredients you have',
    description: 'Provide a list of available ingredients and get 3 recipe suggestions from the AI.',
  })
  suggest(@Request() req: any, @Body() dto: SuggestRecipesDto) {
    return this.aiService
      .suggestRecipes(dto.ingredients, req.user.userId)
      .then((reply) => ({ suggestions: reply }));
  }

  @Post('generate')
  @ApiOperation({
    summary: 'Generate a full recipe from a description',
    description: 'Describe what kind of recipe you want and the AI will generate a complete recipe.',
  })
  async generate(@Request() req: any, @Body() dto: GenerateRecipeDto) {
    const reply = await this.aiService.generateRecipe(dto, req.user.userId);
    try {
      let cleaned = reply.trim();
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleaned = cleaned.substring(firstBrace, lastBrace + 1);
      }
      return { recipe: JSON.parse(cleaned) };
    } catch {
      return { recipe: reply };
    }
  }

  @Post('chat')
  @ApiOperation({
    summary: 'Chat with Bite Bot cooking assistant',
    description:
      'Ask anything cooking-related. Passes the message and optional threadId to store history in DB.',
  })
  chat(@Request() req: any, @Body() dto: ChatDto) {
    return this.aiService.handleUserChat(dto.message, dto.threadId, req.user.userId);
  }

  @Get('threads')
  @ApiOperation({ summary: 'Get all chat threads for the logged-in user' })
  getThreads(@Request() req: any) {
    return this.aiService.getThreads(req.user.userId);
  }

  @Get('threads/:id/messages')
  @ApiOperation({ summary: 'Get all messages in a specific chat thread' })
  getThreadMessages(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.aiService.getThreadMessages(id, req.user.userId);
  }

  @Delete('threads/:id')
  @ApiOperation({ summary: 'Delete a chat thread and all its messages' })
  deleteThread(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.aiService.deleteThread(id, req.user.userId);
  }

  @Post('test-connection')
  @ApiOperation({
    summary: 'Test configuration connection to custom AI API',
    description: 'Provide temporary custom AI endpoint settings to test connection.',
  })
  testConnection(
    @Request() req: any,
    @Body() body: {
      aiProvider: string;
      aiApiKey?: string;
      aiBaseUrl?: string;
      aiModel?: string;
    },
  ) {
    return this.aiService
      .testConnection(req.user.userId, body)
      .then((success) => ({ success }));
  }
}
