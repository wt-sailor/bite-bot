"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Copy, Download, ChefHat, Check, Bot, Plus, X, ListPlus, Flame, Users, Clock, Globe } from "lucide-react";
import { useAIGenerate } from "@/hooks/useAI";
import { useCreateRecipe } from "@/hooks/useRecipes";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { Textarea } from "@/components/ui/Textarea";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";

export default function AiGeneratePage() {
  const router = useRouter();
  
  // Basic states
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | ''>('');
  const [servings, setServings] = useState<number | ''>('');
  const [cuisine, setCuisine] = useState('');
  const [cookTime, setCookTime] = useState<number | ''>('');
  const [mandatoryIngredients, setMandatoryIngredients] = useState<string[]>([]);
  const [ingredientInput, setIngredientInput] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  // Sync params from URL on load
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const promptParam = params.get("prompt");
      const ingredientsParam = params.get("ingredients");
      
      if (promptParam) {
        setDescription(promptParam);
      }
      if (ingredientsParam) {
        const parsed = ingredientsParam
          .split(',')
          .map(i => i.trim().toLowerCase())
          .filter(Boolean);
        setMandatoryIngredients(parsed);
      }
    }
  }, []);

  // Mutations
  const {
    mutate: generateRecipe,
    data: generatedRecipe,
    isPending: isGenerating,
    isError,
    reset,
  } = useAIGenerate();
  
  const { mutate: saveRecipe, isPending: isSaving } = useCreateRecipe();

  const handleAddIngredient = () => {
    const trimmed = ingredientInput.trim().toLowerCase();
    if (trimmed && !mandatoryIngredients.includes(trimmed)) {
      setMandatoryIngredients((prev) => [...prev, trimmed]);
      setIngredientInput('');
    }
  };

  const handleRemoveIngredient = (indexToRemove: number) => {
    setMandatoryIngredients((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddIngredient();
    }
  };

  const handleGenerate = () => {
    if (description.trim()) {
      generateRecipe({
        description,
        difficulty: difficulty || undefined,
        servings: servings || undefined,
        cuisine: cuisine.trim() || undefined,
        cookTimeMinutes: cookTime || undefined,
        ingredients: mandatoryIngredients.length > 0 ? mandatoryIngredients : undefined,
      });
    }
  };

  const handleCopyText = () => {
    if (!generatedRecipe) return;

    const textToCopy = `
Recipe: ${generatedRecipe?.title || ""}
Cuisine: ${generatedRecipe?.cuisine || ""} | Difficulty: ${generatedRecipe?.difficulty ? generatedRecipe.difficulty.charAt(0).toUpperCase() + generatedRecipe.difficulty.slice(1).toLowerCase() : ""}
Cook Time: ${generatedRecipe?.cookTimeMinutes || 0} mins | Servings: ${generatedRecipe?.servings || 0}

Description:
${generatedRecipe?.description || ""}

Ingredients:
${generatedRecipe?.ingredients ? generatedRecipe.ingredients.map((ing) => `- ${ing.amount} ${ing.name}`).join("\n") : ""}

Instructions:
${generatedRecipe?.steps ? generatedRecipe.steps.map((step, idx) => `${idx + 1}. ${step}`).join("\n") : ""}

Tags:
${generatedRecipe?.tags ? generatedRecipe.tags.join(", ") : ""}
    `.trim();

    navigator.clipboard.writeText(textToCopy);
    setIsCopied(true);
    toast.success("Recipe text copied to clipboard!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSaveToAccount = () => {
    if (!generatedRecipe) return;

    saveRecipe(generatedRecipe, {
      onSuccess: () => {
        router.push("/recipes/my");
      },
    });
  };

  const handleClearAll = () => {
    setDescription("");
    setDifficulty("");
    setServings("");
    setCuisine("");
    setCookTime("");
    setMandatoryIngredients([]);
    reset();
  };

  return (
    <PageContainer>
      <PageHeader
        title="AI Recipe Generator"
        description="Configure your culinary preferences and ask BiteBot to output a bespoke, formatted recipe based on your instructions."
      />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Side: Configuration Panel */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 dark:border-zinc-800 dark:bg-zinc-950 shadow-sm space-y-5 h-fit">
          <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-semibold text-sm">
            <Bot className="h-4.5 w-4.5" />
            <span>Recipe Builder Controls</span>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
              Recipe Description / Prompt *
            </label>
            <Textarea
              placeholder="e.g. A fast butter pasta with mushrooms and parsley..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              disabled={isGenerating}
              className="resize-none"
            />
          </div>

          {/* Mandatory Ingredients list */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
              Mandatory Ingredients
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Tomatoes"
                value={ingredientInput}
                onChange={(e) => setIngredientInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isGenerating}
                className="h-9"
              />
              <Button type="button" onClick={handleAddIngredient} variant="outline" size="sm" disabled={isGenerating} className="h-9 flex items-center gap-1">
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
            
            {/* Ingredients Chips */}
            <div className="mt-2 flex flex-wrap gap-1.5 min-h-[32px] items-center">
              {mandatoryIngredients.length === 0 ? (
                <span className="text-[10px] text-stone-400 dark:text-zinc-500 italic">None added yet.</span>
              ) : (
                mandatoryIngredients.map((ing, idx) => (
                  <span
                    key={ing + idx}
                    className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-100/60 pl-2 pr-1 py-0.5 text-xs text-orange-700 dark:bg-orange-950/20 dark:border-orange-900/40 dark:text-orange-400"
                  >
                    {ing}
                    <button
                      type="button"
                      onClick={() => handleRemoveIngredient(idx)}
                      className="rounded-full p-0.5 hover:bg-orange-100 dark:hover:bg-orange-900/60 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Cuisine & Difficulty */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                Cuisine Style
              </label>
              <Input
                placeholder="e.g. Italian, Thai"
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value)}
                disabled={isGenerating}
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                Difficulty
              </label>
              <Select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                disabled={isGenerating}
                className="h-9"
                options={[
                  { value: '', label: 'Any' },
                  { value: 'easy', label: 'Easy' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'hard', label: 'Hard' },
                ]}
              />
            </div>
          </div>

          {/* Servings & Cook Time */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                Servings Count
              </label>
              <Input
                type="number"
                placeholder="e.g. 4"
                value={servings}
                onChange={(e) => setServings(e.target.value ? parseInt(e.target.value) : '')}
                disabled={isGenerating}
                min={1}
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                Cook Time (Mins)
              </label>
              <Input
                type="number"
                placeholder="e.g. 30"
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value ? parseInt(e.target.value) : '')}
                disabled={isGenerating}
                min={1}
                className="h-9"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-orange-50 dark:border-zinc-900">
            {(description || generatedRecipe) && (
              <Button
                variant="ghost"
                onClick={handleClearAll}
                disabled={isGenerating}
                className="text-stone-500 hover:text-stone-800"
              >
                Clear All
              </Button>
            )}
            <Button
              onClick={handleGenerate}
              disabled={!description.trim() || isGenerating}
              isLoading={isGenerating}
              className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Generate Recipe
            </Button>
          </div>
        </div>

        {/* Right Side: Preview Display Workspace */}
        <div className="lg:col-span-7 w-full">
          {isGenerating ? (
            <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 shadow-sm space-y-6">
              <div className="flex items-center gap-2">
                <LoadingSkeleton className="h-5 w-5 rounded-full border-2 border-orange-600 border-t-transparent animate-spin" />
                <span className="text-sm font-medium text-stone-500">
                  Creating culinary masterpiece...
                </span>
              </div>
              <LoadingSkeleton className="h-10 w-3/4 animate-pulse" />
              <LoadingSkeleton className="h-24 w-full animate-pulse" />
              <div className="grid grid-cols-3 gap-4">
                <LoadingSkeleton className="h-10 animate-pulse" />
                <LoadingSkeleton className="h-10 animate-pulse" />
                <LoadingSkeleton className="h-10 animate-pulse" />
              </div>
              <LoadingSkeleton className="h-[200px] animate-pulse" />
            </div>
          ) : generatedRecipe ? (
            <div className="rounded-2xl border border-orange-100 bg-white shadow-sm overflow-hidden dark:border-zinc-800 dark:bg-zinc-950 animate-in fade-in duration-300">
              <div className="h-2 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500" />

              {/* Output Actions Bar */}
              <div className="flex items-center justify-between border-b border-orange-100/60 px-6 py-4 bg-orange-50/10 dark:border-zinc-900 dark:bg-zinc-950/20">
                <span className="text-xs font-semibold text-stone-400 dark:text-zinc-550 uppercase tracking-widest flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-orange-500" /> Generated
                  Recipe
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs flex items-center gap-1 border-orange-200 text-stone-600 hover:bg-orange-50/50"
                    onClick={handleCopyText}
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-green-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {isCopied ? "Copied" : "Copy"}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs flex items-center gap-1 bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
                    onClick={handleSaveToAccount}
                    isLoading={isSaving}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save to Account
                  </Button>
                </div>
              </div>

              {/* Recipe Body */}
              <div className="p-6 space-y-6">
                <div>
                  <span className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                    {generatedRecipe?.cuisine}
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-stone-900 dark:text-zinc-50">
                    {generatedRecipe?.title}
                  </h2>
                </div>

                <p className="text-sm leading-relaxed text-stone-500 dark:text-zinc-400 italic">
                  {generatedRecipe?.description}
                </p>

                {/* Recipe Quick Stats */}
                <div className="flex flex-wrap gap-5 text-xs font-medium text-stone-600 dark:text-zinc-400 bg-orange-50/20 dark:bg-zinc-900/30 p-3.5 rounded-xl border border-orange-100/60 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-orange-500" />
                    <span>Difficulty: <strong>{generatedRecipe?.difficulty ? generatedRecipe.difficulty.charAt(0).toUpperCase() + generatedRecipe.difficulty.slice(1).toLowerCase() : "Medium"}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-orange-500" />
                    <span>Cook Time: <strong>{generatedRecipe?.cookTimeMinutes} mins</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-orange-500" />
                    <span>Servings: <strong>{generatedRecipe?.servings} servings</strong></span>
                  </div>
                </div>

                {/* Ingredients */}
                <div className="border-t border-orange-100/60 pt-5 dark:border-zinc-800">
                  <h4 className="text-sm font-bold text-stone-800 dark:text-zinc-100 mb-3 flex items-center gap-2">
                    <ListPlus className="h-4 w-4 text-orange-500" /> Ingredients List
                  </h4>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {generatedRecipe?.ingredients?.map((ing, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-stone-600 dark:text-zinc-300 flex gap-2"
                      >
                        <span className="font-semibold text-orange-500 shrink-0">
                          •
                        </span>
                        <span>
                          <span className="font-semibold text-stone-850 dark:text-zinc-100">{ing.amount}</span>{" "}
                          {ing.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Steps */}
                <div className="border-t border-orange-100/60 pt-5 dark:border-zinc-800">
                  <h4 className="text-sm font-bold text-stone-800 dark:text-zinc-100 mb-3 flex items-center gap-2">
                    <ChefHat className="h-4 w-4 text-orange-500" /> Directions & Steps
                  </h4>
                  <ol className="space-y-3">
                    {generatedRecipe?.steps?.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex gap-3 text-sm text-stone-600 dark:text-zinc-300"
                      >
                        <span className="font-bold text-orange-500 shrink-0">
                          {idx + 1}.
                        </span>
                        <p className="leading-relaxed">{step}</p>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Tags */}
                {generatedRecipe?.tags && generatedRecipe.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-orange-100/60 pt-4 dark:border-zinc-800">
                    {generatedRecipe.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs bg-stone-105 px-2 py-0.5 rounded text-stone-500 dark:bg-zinc-900 dark:text-zinc-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : isError ? (
            <div className="h-full flex items-center justify-center p-8 border border-red-200 border-dashed rounded-2xl bg-red-50/5 text-center">
              <p className="text-sm text-red-500">
                Failed to generate recipe. Please review your prompt settings and try
                again.
              </p>
            </div>
          ) : (
            <div className="h-[400px] flex flex-col items-center justify-center p-8 border border-orange-100 border-dashed rounded-2xl bg-orange-50/5 text-center">
              <ChefHat className="h-10 w-10 text-orange-300 dark:text-zinc-700 mb-3" />
              <p className="text-sm font-semibold text-stone-700 dark:text-zinc-300 font-bold">
                Recipe Preview Workspace
              </p>
              <p className="text-xs text-stone-400 dark:text-zinc-550 max-w-xs mt-1">
                Configure constraints, add mandatory ingredients, and hit generate. Your tailored culinary guide will be previewed here.
              </p>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
