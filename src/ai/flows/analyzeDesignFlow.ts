"use server";
/**
 * @fileOverview A flow for analyzing the visual design of a resume.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

/* ---------------- INPUT ---------------- */

const AnalyzeDesignInputSchema = z.object({
  documentDataUri: z.string().describe(
    "A document (image or PDF), as a data URI with Base64 encoding."
  ),
});
export type AnalyzeDesignInput = z.infer<typeof AnalyzeDesignInputSchema>;

/* ---------------- OUTPUT SCHEMAS ---------------- */

const LayoutSchema = z.object({
  type: z.string(),
  variant: z.string(),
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
  confidence: z.number().optional(), // ADD-ONLY
});

const AnalyzeDesignOutputSchema = z.object({
  layout: LayoutSchema,
  blocks: z.record(BlockSchema),
});

export type AnalyzeDesignOutput = z.infer<typeof AnalyzeDesignOutputSchema>;

/* ---------------- PUBLIC API ---------------- */

export async function analyzeDesign(
  input: AnalyzeDesignInput
): Promise<AnalyzeDesignOutput> {
  return analyzeDesignFlow(input);
}

/* ---------------- PROMPT ---------------- */

const prompt = ai.definePrompt({
  name: 'analyzeResumeDesignPrompt',
  input: { schema: AnalyzeDesignInputSchema },
  output: { schema: AnalyzeDesignOutputSchema },
  prompt: `
You are a resume design analyzer.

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

/* ---------------- HELPERS (NEW) ---------------- */

function inferConfidence(block: any): number {
  let score = 0.4;
  if (block.role) score += 0.2;
  if (block.sizePolicy) score += 0.1;
  if (block.width && block.height) score += 0.1;
  if (block.type === 'image') score += 0.1;
  if (block.headingStyle) score += 0.1;
  return Math.min(score, 1);
}

function detectPhotoFallback(blocks: Record<string, any>): string | null {
  let bestCandidate: { key: string; score: number } | null = null;
  for (const [key, block] of Object.entries(blocks)) {
    if (block.type !== 'image') continue;
    let score = 0;
    if (key.toLowerCase().includes('photo')) score += 2;
    if (key.toLowerCase().includes('avatar')) score += 1;
    if (block.width && block.width <= 120) score += 1;
    if (block.height && block.height <= 120) score += 1;
    if (block.borderRadius && block.borderRadius >= 8) score += 1;
    if (!bestCandidate || score > bestCandidate.score) {
      bestCandidate = { key, score };
    }
  }
  return bestCandidate?.key ?? null;
}

const AREA_ALIASES: Record<string, string> = {
  header: 'header',
  name: 'header',
  profile: 'photo',
  avatar: 'photo',
  work: 'experience',
  employment: 'experience',
};

function normalizeAreas(layout: any) {
  if (layout && Array.isArray(layout.areas)) {
    layout.areas = layout.areas.map((row: string[]) =>
      row.map((area) => AREA_ALIASES[area.toLowerCase()] ?? area)
    );
  }
}


/* ---------------- FLOW ---------------- */

const analyzeDesignFlow = ai.defineFlow(
  {
    name: 'analyzeDesignFlow',
    inputSchema: AnalyzeDesignInputSchema,
    outputSchema: AnalyzeDesignOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);

    if (!output) {
      throw new Error('Failed to analyze resume design.');
    }
    if (!output.layout || !output.blocks) {
      throw new Error('Invalid design schema returned by AI.');
    }

    // 1. HARDEN LAYOUT (unchanged)
    if (output.layout.type !== 'grid') {
      output.layout.type = 'grid';
    }

    // 2. NORMALIZE GRID AREAS (NEW)
    normalizeAreas(output.layout);

    // 3. DETECT PHOTO (IMPROVED)
    let photoBlockKey: string | null = null;
    for (const [key, block] of Object.entries(output.blocks)) {
      if (
        block.type === 'image' &&
        (block.role === 'profile-photo' ||
          key.toLowerCase().includes('photo'))
      ) {
        photoBlockKey = key;
        break;
      }
    }
    
    // Fallback detection
    if (!photoBlockKey) {
      photoBlockKey = detectPhotoFallback(output.blocks);
    }
    
    // Normalize photo block
    if (photoBlockKey) {
      const photo = output.blocks[photoBlockKey];
      photo.role ??= 'profile-photo';
      photo.sizePolicy ??= 'fixed';
      photo.width ??= 96;
      photo.height ??= 96;
      photo.borderRadius ??= 14;
      photo.objectFit ??= 'cover';
    }

    // 4. SAFETY & CONFIDENCE (NEW)
    for (const block of Object.values(output.blocks)) {
      block.spacingBefore ??= 0;
      block.spacingAfter ??= 8;
      block.confidence ??= inferConfidence(block);
    }

    return output;
  }
);
