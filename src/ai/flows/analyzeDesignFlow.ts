"use server";
/**
 * @fileOverview A flow for analyzing the visual design of a resume.
 *
 * - analyzeDesign - A function that handles resume design analysis.
 * - AnalyzeDesignInput - The input type for the analyzeDesign function.
 * - AnalyzeDesignOutput - The return type for the analyzeDesign function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeDesignInputSchema = z.object({
  documentDataUri: z
    .string()
    .describe(
      "A document (image or PDF), as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'"
    ),
});
export type AnalyzeDesignInput = z.infer<typeof AnalyzeDesignInputSchema>;

const LayoutSchema = z.object({
  type: z.string(), // "grid"
  variant: z.string(), // "asymmetric" etc.
  columns: z.array(z.number()),
  areas: z.array(z.array(z.string())),
  rowGap: z.number().optional(),
  columnGap: z.number().optional(),
});

const BlockSchema = z.object({
  type: z.string(),
  role: z.string().optional(),
  sizePolicy: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  borderRadius: z.number().optional(),
  objectFit: z.string().optional(),
  headingStyle: z.string().optional(),
  spacingBefore: z.number().optional(),
  spacingAfter: z.number().optional(),
});

const AnalyzeDesignOutputSchema = z.object({
  layout: LayoutSchema,
  blocks: z.record(BlockSchema),
});


export type AnalyzeDesignOutput = z.infer<typeof AnalyzeDesignOutputSchema>;

export async function analyzeDesign(input: AnalyzeDesignInput): Promise<AnalyzeDesignOutput> {
  return analyzeDesignFlow(input);
}


const prompt = ai.definePrompt({
  name: 'analyzeResumeDesignPrompt',
  input: {schema: AnalyzeDesignInputSchema},
  output: {schema: AnalyzeDesignOutputSchema},
  prompt: `You are a resume design analyzer.

Analyze the provided resume image and return a structured designJSON.

IMPORTANT RULES:
- DO NOT describe columns.
- DO NOT use absolute positioning.
- DO NOT hard-lock blocks to left/right columns.
- USE grid-based layout with named areas.
- Capture visual intent exactly as displayed.

Identify:
1. Grid type (single, two-column, asymmetric)
2. Grid areas with visual names (photo, experience, skills, projects)
3. Block types (text, image, list, progress-bar)
4. Visual constraints (spacing, size, alignment)
5. Page-safe layout suitable for PDF rendering

Return ONLY valid JSON.
`,
});

const analyzeDesignFlow = ai.defineFlow(
  {
    name: 'analyzeDesignFlow',
    inputSchema: AnalyzeDesignInputSchema,
    outputSchema: AnalyzeDesignOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Failed to analyze resume design.');
    }
     if (!output.layout || !output.blocks) {
      throw new Error("Invalid design schema returned by AI.");
    }
    // Post-generation validation and normalization can happen here
    if (output.layout.type !== 'grid') {
        console.warn(`AI returned layout type "${output.layout.type}", enforcing "grid".`);
        output.layout.type = 'grid';
    }
    return output;
  }
);
