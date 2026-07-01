import { Injectable, InternalServerErrorException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { decrypt } from '../utils/encryption';
import { ChatThread } from './entity/chat-thread.entity';
import { ChatMessageEntity } from './entity/chat-message.entity';
import { GenerateRecipeDto } from './dto/ai.dto';
import { AiConfig } from '../users/entity/ai-config.entity';

@Injectable()
export class AiService {
  constructor(
    private readonly usersService: UsersService,
    @InjectRepository(ChatThread)
    private readonly threadRepository: Repository<ChatThread>,
    @InjectRepository(ChatMessageEntity)
    private readonly messageRepository: Repository<ChatMessageEntity>,
    @InjectRepository(AiConfig)
    private readonly aiConfigRepository: Repository<AiConfig>,
  ) {}

  async suggestRecipes(ingredients: string[], userId?: number): Promise<string> {
    const list = ingredients.join(', ');
    const dietaryPrompt = await this.getDietaryInstruction(userId);
    return this.chat(userId, [
      {
        role: 'system',
        content:
          `You are a professional chef assistant.${dietaryPrompt} When given a list of ingredients, suggest 3 recipes the user can make. For each recipe include a short title, brief description, and key steps. Be concise and practical.`,
      },
      {
        role: 'user',
        content: `I have these ingredients: ${list}. What recipes can I make?`,
      },
    ]);
  }

  async generateRecipe(dto: GenerateRecipeDto, userId?: number): Promise<string> {
    let prompt = `Generate a recipe for: ${dto.description}.`;
    
    if (dto.ingredients && dto.ingredients.length > 0) {
      prompt += ` The recipe MUST include these ingredients: ${dto.ingredients.join(', ')}.`;
    }
    if (dto.difficulty) {
      prompt += ` The recipe difficulty MUST be: ${dto.difficulty}.`;
    }
    if (dto.servings) {
      prompt += ` The recipe servings MUST be: ${dto.servings}.`;
    }
    if (dto.cuisine) {
      prompt += ` The recipe cuisine style MUST be: ${dto.cuisine}.`;
    }
    if (dto.cookTimeMinutes) {
      prompt += ` The recipe cook time should be approximately: ${dto.cookTimeMinutes} minutes.`;
    }

    const dietaryPrompt = await this.getDietaryInstruction(userId);

    return this.chat(userId, [
      {
        role: 'system',
        content:
          `You are Chef BiteBot, a world-class professional chef.${dietaryPrompt} Generate a single detailed recipe based on the user instructions.
          
          If the prompt is valid and relates to cooking/food, output ONLY a valid JSON object matching this schema:
          {"title": "...", "description": "...", "cuisine": "...", "difficulty": "easy|medium|hard", "cookTimeMinutes": 30, "servings": 4, "ingredients": [{"name": "...", "amount": "..."}], "steps": ["...", "..."], "tags": ["...", "..."]}
          
          If the prompt is invalid, nonsensical, not food-related, or cannot be processed, you MUST return a JSON object containing an "error" key with a helpful explanation:
          {"error": "Description of the error"}
          
          Return ONLY the raw JSON object. Do not wrap it in markdown code blocks like \`\`\`json.`,
      },
      {
        role: 'user',
        content: prompt,
      },
    ]);
  }

  async cookingChat(
    message: string,
    history: { role: 'user' | 'assistant'; content: string }[] = [],
    userId?: number,
  ): Promise<string> {
    return this.chat(userId, [
      {
        role: 'system',
        content:
          'You are Chef BiteBot, a world-class, friendly, and knowledgeable AI culinary assistant. Help users with recipes, cooking techniques, ingredient substitutions, and food-related questions. Format your answers beautifully using clear paragraphs, bold terms, bullet points, and numbered lists where appropriate to make instructions extremely readable and easy to scan while cooking.',
      },
      ...history,
      { role: 'user', content: message },
    ]);
  }

  async testConnection(
    userId: number,
    config: {
      aiProvider: string;
      aiApiKey?: string;
      aiBaseUrl?: string;
      aiModel?: string;
      id?: number;
    },
  ): Promise<boolean> {
    try {
      let key = config.aiApiKey || '';
      
      // If the key is the placeholder/mask, retrieve the key from database
      if (key.includes('••••')) {
        if (config.id) {
          const dbConfig = await this.aiConfigRepository.findOne({
            where: { id: config.id, user: { id: userId } },
          });
          if (dbConfig && dbConfig.aiApiKey) {
            key = decrypt(dbConfig.aiApiKey);
          }
        } else {
          const activeConfig = await this.aiConfigRepository.findOne({
            where: { user: { id: userId }, isActive: true },
          });
          if (activeConfig && activeConfig.aiApiKey) {
            key = decrypt(activeConfig.aiApiKey);
          }
        }
      }

      if (!key && config.aiProvider !== 'system') {
        throw new Error('API key is required to test the connection.');
      }

      const provider = config.aiProvider.toLowerCase();

      if (provider === 'system') {
        const testMessages = [{ role: 'user' as const, content: 'Hi' }];
        const reply = await this.executeSystemCall(testMessages);
        return reply.length > 0;
      }

      const baseUrl = config.aiBaseUrl?.trim();
      const modelName = config.aiModel?.trim();

      if (!baseUrl) {
        throw new Error('API Endpoint (Base URL) is required.');
      }

      if (!modelName) {
        throw new Error('Model Identifier is required.');
      }

      const testMessages = [{ role: 'user' as const, content: 'Hi' }];
      const reply = await this.executeCustomCall(provider, key, baseUrl, modelName, testMessages);
      return reply.length > 0;
    } catch (error) {
      console.error('Test connection failed: ', error);
      throw new Error(error instanceof Error ? error.message : 'Connection test failed');
    }
  }

  private async chat(
    userId: number | undefined,
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  ): Promise<string> {
    if (!userId) {
      return this.executeSystemCall(messages);
    }

    try {
      const activeConfig = await this.aiConfigRepository.findOne({
        where: { user: { id: userId }, isActive: true },
      });

      if (!activeConfig || activeConfig.aiProvider === 'system' || !activeConfig.aiApiKey) {
        return this.executeSystemCall(messages);
      }

      const decryptedKey = decrypt(activeConfig.aiApiKey);
      if (!decryptedKey) {
        return this.executeSystemCall(messages);
      }

      const baseUrl = activeConfig.aiBaseUrl?.trim();
      const modelName = activeConfig.aiModel?.trim();
      const provider = activeConfig.aiProvider.toLowerCase();

      if (!baseUrl || !modelName) {
        return this.executeSystemCall(messages);
      }

      return await this.executeCustomCall(provider, decryptedKey, baseUrl, modelName, messages);
    } catch (error) {
      console.error('AI Request error: ', error);
      throw new InternalServerErrorException(
        `AI Request failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private async executeSystemCall(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  ): Promise<string> {
    try {
      const baseUrl = process.env.AI_API_ENDPOINT || process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1';
      const apiKey = process.env.AI_API_KEY || '';
      const modelName = process.env.AI_MODEL || 'llama-3.3-70b-versatile';
      const provider = process.env.AI_PROVIDER || 'openai';

      if (!apiKey) {
        throw new Error('System AI API Key is not configured in .env files.');
      }

      return await this.executeCustomCall(provider, apiKey, baseUrl, modelName, messages);
    } catch (error) {
      console.error('System AI API call error:', error);
      throw new InternalServerErrorException(
        `AI service is temporarily unavailable: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private async executeCustomCall(
    provider: string,
    apiKey: string,
    baseUrl: string,
    modelName: string,
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  ): Promise<string> {
    const isAnthropic = provider === 'anthropic' || baseUrl.includes('anthropic.com');

    if (isAnthropic) {
      const cleanBase = baseUrl.replace(/\/$/, '');
      const url = cleanBase.includes('/v1') ? `${cleanBase}/messages` : `${cleanBase}/v1/messages`;
      
      const systemMessage = messages.find((m) => m.role === 'system')?.content;
      const filteredMessages = messages.filter((m) => m.role !== 'system');

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: modelName,
          max_tokens: 1024,
          system: systemMessage,
          messages: filteredMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Anthropic API error: ${response.status} - ${errText}`);
      }

      const resData: any = await response.json();
      return resData.content?.[0]?.text ?? '';
    } else {
      const cleanBase = baseUrl.replace(/\/$/, '');
      const url = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages,
          temperature: 0.7,
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`AI API error: ${response.status} - ${errText}`);
      }

      const resData: any = await response.json();
      return resData.choices?.[0]?.message?.content ?? '';
    }
  }

  async handleUserChat(
    message: string,
    threadId: number | undefined,
    userId: number,
  ): Promise<{ reply: string; threadId: number; title: string }> {
    let thread: ChatThread;

    if (threadId) {
      const found = await this.threadRepository.findOne({
        where: { id: threadId },
        relations: { user: true },
      });
      if (!found) {
        throw new NotFoundException(`Chat thread #${threadId} not found`);
      }
      if (found.user.id !== userId) {
        throw new ForbiddenException('You can only access your own chat threads');
      }
      thread = found;
    } else {
      const title = message.slice(0, 35) + (message.length > 35 ? '...' : '');
      const user = await this.usersService.findOne(userId);
      thread = this.threadRepository.create({
        title,
        user,
      });
      thread = await this.threadRepository.save(thread);
    }

    // Save user message to database
    const userMsg = this.messageRepository.create({
      role: 'user',
      content: message,
      thread,
    });
    await this.messageRepository.save(userMsg);

    // Get message history so far
    const messages = await this.messageRepository.find({
      where: { thread: { id: thread.id } },
      order: { createdAt: 'ASC' },
    });

    const dietaryPrompt = await this.getDietaryInstruction(userId);
    const aiMessages = [
      {
        role: 'system' as const,
        content:
          `You are Chef BiteBot, a world-class, friendly, and knowledgeable AI culinary assistant.${dietaryPrompt} Help users with recipes, cooking techniques, ingredient substitutions, and food-related questions. Format your answers beautifully using clear paragraphs, bold terms, bullet points, and numbered lists where appropriate to make instructions extremely readable and easy to scan while cooking.`,
      },
      ...messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    let reply = '';
    try {
      reply = await this.chat(userId, aiMessages);
    } catch (err) {
      throw err;
    }

    // Save assistant message to database
    const assistantMsg = this.messageRepository.create({
      role: 'assistant',
      content: reply,
      thread,
    });
    await this.messageRepository.save(assistantMsg);

    // Touch thread's updatedAt time
    thread.updatedAt = new Date();
    await this.threadRepository.save(thread);

    return {
      reply,
      threadId: thread.id,
      title: thread.title,
    };
  }

  async getThreads(userId: number): Promise<ChatThread[]> {
    return this.threadRepository.find({
      where: { user: { id: userId } },
      order: { updatedAt: 'DESC' },
    });
  }

  async getThreadMessages(threadId: number, userId: number): Promise<ChatMessageEntity[]> {
    const thread = await this.threadRepository.findOne({
      where: { id: threadId },
      relations: { user: true },
    });
    if (!thread) {
      throw new NotFoundException(`Chat thread #${threadId} not found`);
    }
    if (thread.user.id !== userId) {
      throw new ForbiddenException('You can only access your own chat threads');
    }

    return this.messageRepository.find({
      where: { thread: { id: threadId } },
      order: { createdAt: 'ASC' },
    });
  }

  async deleteThread(threadId: number, userId: number): Promise<{ success: boolean }> {
    const thread = await this.threadRepository.findOne({
      where: { id: threadId },
      relations: { user: true },
    });
    if (!thread) {
      throw new NotFoundException(`Chat thread #${threadId} not found`);
    }
    if (thread.user.id !== userId) {
      throw new ForbiddenException('You can only access your own chat threads');
    }

    await this.threadRepository.remove(thread);
    return { success: true };
  }

  private async getDietaryInstruction(userId?: number): Promise<string> {
    if (!userId) return '';
    try {
      const user = await this.usersService.findOne(userId);
      if (!user || !user.dietaryPreference || user.dietaryPreference === 'none') {
        return '';
      }

      const pref = user.dietaryPreference.toLowerCase();
      if (pref === 'veg') {
        return ' The user is Vegetarian. Strictly DO NOT suggest or include any meat, poultry, beef, pork, fish, seafood, eggs, or animal-derived broths. All recipe ingredients must be lacto-vegetarian (strictly no eggs).';
      }
      if (pref === 'vegan') {
        return ' The user is Vegan. Strictly DO NOT suggest or include any meat, poultry, beef, pork, fish, seafood, eggs, dairy, honey, gelatin, or animal products. All recipe ingredients must be strictly plant-based (vegan).';
      }
      if (pref.startsWith('custom:')) {
        const allowed = pref
          .replace('custom:', '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const allProteins = ['chicken', 'mutton', 'fish', 'beef', 'pork', 'eggs', 'dairy'];
        const excluded = allProteins.filter((p) => !allowed.includes(p));

        let instruction = ' The user has custom dietary preferences. You must strictly follow these rules:';
        if (allowed.length > 0) {
          instruction += ` Allowed proteins/ingredients: [${allowed.join(', ')}].`;
        }
        if (excluded.length > 0) {
          const mappedExclusions = excluded.map((p) => {
            if (p === 'fish') return 'fish/seafood/shellfish';
            return p;
          });
          instruction += ` Strictly EXCLUDE and DO NOT suggest or include any: [${mappedExclusions.join(', ')}].`;
        }
        return instruction;
      }
      if (pref === 'seafood') {
        return ' The user prefers Seafood. Emphasize fish, shellfish, and seafood recipes.';
      }
      if (pref === 'indian-non-veg') {
        return ' The user is Indian Non-Vegetarian (chicken, mutton, and fish only). Strictly DO NOT suggest or include pork, beef, shellfish, or other meats. You are limited to chicken, mutton, and fish/seafood only for meat suggestions.';
      }
      if (pref === 'non-veg') {
        return ' The user prefers Non-Vegetarian. You may suggest poultry, beef, pork, lamb, and other meats.';
      }
      return '';
    } catch {
      return '';
    }
  }
}
