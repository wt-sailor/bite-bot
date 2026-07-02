import { api } from './axios';
import { ChatMessage, Recipe, AIGeneratedRecipe } from '@/types';

// Helper to parse unstructured markdown recipes from the AI generator into structured objects
function parseRecipeMarkdown(markdown: string): AIGeneratedRecipe {
  const lines = markdown.split('\n').map((l) => l.trim());
  
  let title = 'AI Generated Recipe';
  let description = '';
  let cuisine = 'General';
  let difficulty: 'easy' | 'medium' | 'hard' = 'medium';
  let cookTimeMinutes = 30;
  let servings = 4;
  const ingredients: { name: string; amount: string }[] = [];
  const steps: string[] = [];
  const tags: string[] = [];

  let section: 'none' | 'description' | 'ingredients' | 'steps' = 'none';

  // 1. Try to extract Title from the first few lines
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const line = lines[i];
    if (line.startsWith('**') && line.endsWith('**')) {
      title = line.replace(/\*\*/g, '').replace(/Recipe$/i, '').trim();
      break;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Remove bolding asterisks to make parsing easy and robust
    const cleanLine = line.replace(/\*\*/g, '').trim();
    const lowerLine = cleanLine.toLowerCase();

    // Identify section transitions
    if (lowerLine.startsWith('description:')) {
      description = cleanLine.substring(12).trim();
      section = 'none';
      continue;
    } else if (lowerLine.startsWith('ingredient list:') || lowerLine.startsWith('ingredients:')) {
      section = 'ingredients';
      continue;
    } else if (
      lowerLine.startsWith('step-by-step instructions:') ||
      lowerLine.startsWith('instructions:') ||
      lowerLine.startsWith('directions:') ||
      lowerLine.startsWith('steps:')
    ) {
      section = 'steps';
      continue;
    }

    // Parse metadata lines
    if (lowerLine.startsWith('cook time:')) {
      section = 'none';
      const numMatch = cleanLine.match(/\d+/);
      if (numMatch) cookTimeMinutes = parseInt(numMatch[0]);
      continue;
    }
    if (lowerLine.startsWith('servings:')) {
      section = 'none';
      const numMatch = cleanLine.match(/\d+/);
      if (numMatch) servings = parseInt(numMatch[0]);
      continue;
    }
    if (lowerLine.startsWith('difficulty level:') || lowerLine.startsWith('difficulty:')) {
      section = 'none';
      const val = cleanLine.split(':')[1]?.trim().toLowerCase() || 'medium';
      if (val.includes('easy')) difficulty = 'easy';
      else if (val.includes('hard')) difficulty = 'hard';
      else difficulty = 'medium';
      continue;
    }
    if (lowerLine.startsWith('cuisine type:') || lowerLine.startsWith('cuisine:')) {
      section = 'none';
      cuisine = cleanLine.split(':')[1]?.trim() || 'General';
      continue;
    }
    if (lowerLine.startsWith('tags:')) {
      section = 'none';
      const val = cleanLine.split(':')[1]?.trim() || '';
      const splitTags = val.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean);
      tags.push(...splitTags);
      continue;
    }

    // Parse list rows depending on the current active section
    if (section === 'ingredients') {
      if (cleanLine.startsWith('-') || cleanLine.startsWith('*')) {
        const clean = cleanLine.replace(/^[-*+]\s+/, '').trim();
        // Regex to separate units/amounts from ingredient names
        const numUnitRegex = /^((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+\.\d+|\d+|[\u00BC-\u00BE\u2150-\u215E]+)(?:\s*(?:tbsp|tablespoon|tablespoons|tsp|teaspoon|teaspoons|cup|cups|g|gram|grams|ml|l|oz|ounce|ounces|pound|pounds|lb|lbs|clove|cloves|medium|large|small|pinch|pinches|slice|slices|can|cans|pkg|package|packages)\b)?)(.*)$/i;
        const match = clean.match(numUnitRegex);
        if (match) {
          const amt = match[1].trim();
          const name = match[2].trim().replace(/^of\s+/i, '');
          ingredients.push({ name: name || 'Ingredient', amount: amt || 'As needed' });
        } else {
          ingredients.push({ name: clean, amount: 'As needed' });
        }
      }
    } else if (section === 'steps') {
      if (/^\d+\./.test(cleanLine)) {
        steps.push(cleanLine.replace(/^\d+\.\s*/, '').trim());
      }
    }
  }

  // Fallbacks
  if (!description && steps.length > 0) {
    description = `Enjoy this delicious ${cuisine.toLowerCase()} recipe.`;
  }
  if (tags.length === 0) {
    tags.push(cuisine.toLowerCase(), difficulty, 'ai-chef');
  }

  return {
    title,
    description,
    cuisine,
    difficulty,
    cookTimeMinutes,
    servings,
    ingredients: ingredients.length > 0 ? ingredients : [{ name: 'Ingredient', amount: 'As needed' }],
    steps: steps.length > 0 ? steps : ['Cook and serve.'],
    tags,
  };
}

// Helper to parse unstructured recipe suggestions markdown from the AI suggest endpoint
function parseSuggestionsMarkdown(markdown: string): Recipe[] {
  const lines = markdown.split('\n').map((l) => l.trim());
  const suggestions: Recipe[] = [];
  
  let currentRecipe: Partial<Recipe> | null = null;
  let index = 0;
  let currentField: 'none' | 'description' | 'steps' = 'none';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Remove bolding asterisks to make parsing easy and robust
    const cleanLine = line.replace(/\*\*/g, '').trim();

    // Check for recipe start: supports "1. Title", "### 1. Title", "### Title"
    const titleMatch = cleanLine.match(/^(?:###?\s+)?\d+\.\s*(.*)$/) || cleanLine.match(/^###\s+(.*)$/);
    if (titleMatch) {
      const potentialTitle = titleMatch[1].trim();
      const lowerPotential = potentialTitle.toLowerCase();
      
      // Prevent false matches on sections like description or instructions
      if (
        !lowerPotential.startsWith('description') && 
        !lowerPotential.startsWith('key steps') && 
        !lowerPotential.startsWith('instruction') && 
        !lowerPotential.startsWith('ingredient')
      ) {
        if (currentRecipe) {
          suggestions.push(currentRecipe as Recipe);
        }
        currentRecipe = {
          id: `suggested-${index++}`,
          title: potentialTitle,
          description: '',
          cuisine: 'Suggested',
          difficulty: 'medium',
          cookTimeMinutes: 20,
          servings: 4,
          ingredients: [],
          steps: [],
          tags: ['suggested'],
        };
        currentField = 'none';
        continue;
      }
    }

    if (currentRecipe) {
      const descMatch = cleanLine.match(/^(?:[-*+]\s+)?description\s*:\s*(.*)$/i);
      const stepsMatch = cleanLine.match(/^(?:[-*+]\s+)?(?:key\s+)?(?:steps|instructions)\s*:\s*(.*)$/i);

      if (descMatch) {
        currentRecipe.description = descMatch[1].trim();
        currentField = currentRecipe.description ? 'none' : 'description';
      } else if (stepsMatch) {
        const stepVal = stepsMatch[1].trim();
        if (stepVal) {
          currentRecipe.steps = [stepVal];
        }
        currentField = 'steps';
      } else {
        // Multi-line continuation parsing
        if (currentField === 'description') {
          currentRecipe.description = (currentRecipe.description + ' ' + cleanLine).trim();
        } else if (currentField === 'steps') {
          if (cleanLine.startsWith('-') || cleanLine.startsWith('*') || /^\d+\./.test(cleanLine)) {
            const stepText = cleanLine.replace(/^[-*+]\s+/, '').replace(/^\d+\.\s*/, '').trim();
            if (stepText) {
              currentRecipe.steps = [...(currentRecipe.steps || []), stepText];
            }
          } else {
            currentRecipe.steps = [...(currentRecipe.steps || []), cleanLine];
          }
        }
      }
    }
  }

  if (currentRecipe) {
    suggestions.push(currentRecipe as Recipe);
  }

  return suggestions;
}

export interface GenerateRecipePayload {
  description: string;
  ingredients?: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
  servings?: number;
  cuisine?: string;
  cookTimeMinutes?: number;
}

function cleanAndParseJson(raw: string): any {
  let cleaned = raw.trim();
  
  // Find first { and last } to safely extract JSON object and bypass any LLM conversational padding
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();
  }
  
  const parsed = JSON.parse(cleaned);
  if (typeof parsed === 'string') {
    return cleanAndParseJson(parsed);
  }
  return parsed;
}

export const aiService = {
  async suggestRecipes(ingredients: string[], signal?: AbortSignal): Promise<Recipe[]> {
    const response = await api.post<{ suggestions: string }>('/ai/suggest', { ingredients }, { signal });
    return parseSuggestionsMarkdown(response.data.suggestions);
  },

  async generateRecipe(payload: GenerateRecipePayload, signal?: AbortSignal): Promise<AIGeneratedRecipe> {
    const response = await api.post<{ recipe: string | AIGeneratedRecipe | { error: string } }>('/ai/generate', payload, { signal });
    const recipeData = response.data.recipe;

    if (typeof recipeData === 'object' && recipeData !== null) {
      if ('error' in recipeData) {
        throw new Error(recipeData.error);
      }
      return recipeData as AIGeneratedRecipe;
    }

    try {
      const parsed = cleanAndParseJson(recipeData as string);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        throw new Error(parsed.error);
      }
      return parsed;
    } catch (e) {
      console.error('Failed to parse structured JSON recipe:', e);
      if (e instanceof Error && e.message && !e.message.includes('JSON')) {
        throw e;
      }
      return parseRecipeMarkdown(recipeData as string);
    }
  },

  async chatWithAI(
    message: string,
    history: Omit<ChatMessage, 'id'>[],
    signal?: AbortSignal
  ): Promise<{ reply: string }> {
    const response = await api.post<{ reply: string }>('/ai/chat', { message, history }, { signal });
    return response.data;
  },
};
