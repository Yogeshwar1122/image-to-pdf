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
  maxWidth: z.number().optional(), // ADD-ONLY
  maxHeight: z.number().optional(), // ADD-ONLY
});

const AnalyzeDesignOutputSchema = z.object({
  layout: LayoutSchema,
  blocks: z.record(BlockSchema),
  pageQualityScore: z.number().optional(), // ADD-ONLY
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

/* ---------------- HELPERS ---------------- */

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
      row.map((area) => (AREA_ALIASES[area.toLowerCase()] ?? area).toLowerCase())
    );
  }
}

// AUTO-REPAIR
function repairMissingAreas(layout: any, blocks: any) {
  if (!layout || !Array.isArray(layout.areas)) return;
  const usedAreas = new Set(layout.areas.flat());
  for (const key of Object.keys(blocks)) {
    if (!usedAreas.has(key)) {
      layout.areas.push([key]); // Append missing blocks safely
    }
  }
}

// IMAGE BLEED PREVENTION
function preventImageBleed(block: any) {
  if (block.type !== 'image') return;
  block.maxWidth ??= 120;
  block.maxHeight ??= 120;

  if (block.width && block.width > block.maxWidth) {
    block.width = block.maxWidth;
  }
  if (block.height && block.height > block.maxHeight) {
    block.height = block.maxHeight;
  }
  block.objectFit ??= 'cover';
}

// PAGE QUALITY SCORE
function calculatePageQuality(output: AnalyzeDesignOutput): number {
  let score = 1;
  // Grid completeness
  const areaSet = new Set(output.layout.areas.flat());
  if (areaSet.has('unknown')) score -= 0.15;
  if (Object.keys(output.blocks).length > areaSet.size) score -= 0.1;
  
  // Image safety
  for (const block of Object.values(output.blocks)) {
    if (block.type === 'image') {
      if ((block.width ?? 0) > 140) score -= 0.1;
      if ((block.height ?? 0) > 140) score -= 0.1;
    }
  }
  // Spacing consistency
  const spacings = Object.values(output.blocks).map(b => b.spacingAfter ?? 0);
  if (spacings.length > 1) {
    const variance = Math.max(...spacings) - Math.min(...spacings);
    if (variance > 16) score -= 0.1;
  }

  return Math.max(0.6, Math.min(score, 1));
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
    if (!output.blocks) {
      output.blocks = {};
    }

    // 1. TEMPLATE AUTO-REPAIR
    if (!output.layout?.areas?.length) {
      output.layout = {
        type: 'grid',
        variant: 'single-column',
        columns: [1],
        areas: Object.keys(output.blocks).map(k => [k]),
      };
    }
    repairMissingAreas(output.layout, output.blocks);

    // 2. HARDEN LAYOUT
    if (output.layout.type !== 'grid') {
      output.layout.type = 'grid';
    }

    // 3. NORMALIZE GRID AREAS
    normalizeAreas(output.layout);

    // 4. DETECT & NORMALIZE PHOTO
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
    
    if (!photoBlockKey) {
      photoBlockKey = detectPhotoFallback(output.blocks);
    }
    
    if (photoBlockKey) {
      const photo = output.blocks[photoBlockKey];
      photo.role ??= 'profile-photo';
      photo.sizePolicy ??= 'fixed';
      photo.width ??= 96;
      photo.height ??= 96;
      photo.borderRadius ??= 14;
      photo.objectFit ??= 'cover';
    }

    // 5. SAFETY, CONFIDENCE & BLEED PREVENTION
    for (const block of Object.values(output.blocks)) {
      block.spacingBefore ??= 0;
      block.spacingAfter ??= 8;
      block.confidence ??= inferConfidence(block);
      preventImageBleed(block);
    }

    // 6. PAGE QUALITY SCORE
    output.pageQualityScore = calculatePageQuality(output);

    return output;
  }
);
