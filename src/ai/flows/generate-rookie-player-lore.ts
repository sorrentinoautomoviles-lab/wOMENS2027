'use server';
/**
 * @fileOverview A Genkit flow for generating unique backstories and flavor text for new 'rookie' players.
 *
 * - generateRookiePlayerLore - A function that handles the lore generation process.
 * - GenerateRookiePlayerLoreInput - The input type for the generateRookiePlayerLore function.
 * - GenerateRookiePlayerLoreOutput - The return type for the generateRookiePlayerLore function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRookiePlayerLoreInputSchema = z.object({
  playerName: z.string().describe("The name of the rookie player."),
  generalMuscleToneScore: z.number().min(1).max(10).describe("The player's general muscle tone score (1-10)."),
  heightScore: z.number().min(1).max(10).describe("The player's height score (1-10), relative to others."),
  overallScore: z.number().min(1).max(10).describe("The player's overall combat and aesthetic score (1-10).")
});
export type GenerateRookiePlayerLoreInput = z.infer<typeof GenerateRookiePlayerLoreInputSchema>;

const GenerateRookiePlayerLoreOutputSchema = z.object({
  backstory: z.string().describe("A unique and immersive backstory for the rookie player, detailing their origins and journey to becoming a Valor Queen."),
  flavorText: z.string().describe("A short, evocative flavor text or quote that captures the player's essence and fighting style.")
});
export type GenerateRookiePlayerLoreOutput = z.infer<typeof GenerateRookiePlayerLoreOutputSchema>;

export async function generateRookiePlayerLore(input: GenerateRookiePlayerLoreInput): Promise<GenerateRookiePlayerLoreOutput> {
  return generateRookiePlayerLoreFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRookiePlayerLorePrompt',
  input: {schema: GenerateRookiePlayerLoreInputSchema},
  output: {schema: GenerateRookiePlayerLoreOutputSchema},
  prompt: `You are a mystical storyteller in the world of Valor Queens TCG. Your task is to craft compelling backstories and evocative flavor text for new 'rookie' players based on their name and core attributes.\n\nThe game is a fantasy card battle game, so the lore should reflect a sense of magic, power, and a journey to become a champion.\n\nPlayer Name: {{{playerName}}}\nGeneral Muscle Tone Score: {{{generalMuscleToneScore}}} (1-10)\nHeight Score: {{{heightScore}}} (1-10)\nOverall Score: {{{overallScore}}} (1-10)\n\nConsider these attributes to influence the player's history, their personality, and their potential in the game. For example, a high muscle tone might suggest a warrior from a physically demanding land, while a low score might imply reliance on agility or cunning. A high overall score should reflect a character with great potential or a strong presence.\n\nGenerate a unique backstory and a short flavor text/quote. Make it inspiring and fitting for a fantasy card game.`
});

const generateRookiePlayerLoreFlow = ai.defineFlow(
  {
    name: 'generateRookiePlayerLoreFlow',
    inputSchema: GenerateRookiePlayerLoreInputSchema,
    outputSchema: GenerateRookiePlayerLoreOutputSchema
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
