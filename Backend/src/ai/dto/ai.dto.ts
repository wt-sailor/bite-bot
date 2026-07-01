import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsString,
  ValidateNested,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SuggestRecipesDto {
  @ApiProperty({
    type: [String],
    example: ['chicken', 'garlic', 'lemon', 'rosemary'],
    description: 'List of ingredients you have on hand',
  })
  @IsArray()
  @IsString({ each: true })
  ingredients!: string[];
}

export class GenerateRecipeDto {
  @ApiProperty({
    example:
      'A spicy Thai noodle dish with peanut sauce, ready in under 20 minutes',
    description: 'Describe the recipe you want to generate',
  })
  @IsString()
  description!: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  ingredients?: string[];

  @ApiPropertyOptional({ enum: ['easy', 'medium', 'hard'] })
  @IsIn(['easy', 'medium', 'hard'])
  @IsOptional()
  difficulty?: 'easy' | 'medium' | 'hard';

  @ApiPropertyOptional()
  @IsOptional()
  servings?: number;

  @ApiPropertyOptional()
  @IsOptional()
  cuisine?: string;

  @ApiPropertyOptional()
  @IsOptional()
  cookTimeMinutes?: number;
}

export class ChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'How do I make pasta from scratch?' })
  @IsString()
  content!: string;
}

export class ChatDto {
  @ApiProperty({ example: 'What can I make with eggs and cheese?' })
  @IsString()
  message!: string;

  @ApiPropertyOptional({
    type: Number,
    description: 'Thread ID to continue an existing chat thread',
  })
  @IsOptional()
  threadId?: number;
}
