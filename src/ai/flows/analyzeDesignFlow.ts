'use server';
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

const SectionConfigSchema = z.object({
    column: z.enum(['full', 'left', 'right', 'main']),
    spacingAfter: z.number(),
    elements: z.array(z.string()).optional(),
  });

const AnalyzeDesignOutputSchema = z.object({
  meta: z.object({
    version: z.string().default('1.0.0'),
    source: z.enum(['vision-ai']),
    confidence: z.number().min(0).max(1),
    locked: z.boolean().default(true),
  }),
  page: z.object({
    size: z.enum(['A4', 'Letter', 'Unknown']),
    orientation: z.enum(['portrait', 'landscape']),
    unit: z.enum(['pt']),
    margin: z.object({
      top: z.number().nullable(),
      right: z.number().nullable(),
      bottom: z.number().nullable(),
      left: z.number().nullable(),
    }),
  }),
  grid: z.object({
    type: z.enum(['single-column', 'two-column', 'mixed']),
    gap: z.number().nullable(),
    columns: z.array(z.object({
      id: z.enum(['left', 'right', 'main']),
      width: z.number().min(0).max(1).nullable(),
      flow: z.enum(['vertical']),
    })),
  }),
  typography: z.object({
    fontFamily: z.object({
      primary: z.string(),
      secondary: z.string(),
    }),
    scale: z.object({
      name: z.object({
        size: z.number(),
        weight: z.number(),
        lineHeight: z.number(),
        letterSpacing: z.number(),
        transform: z.enum(['uppercase', 'lowercase', 'capitalize', 'none']).optional(),
      }),
      sectionTitle: z.object({
        size: z.number(),
        weight: z.number(),
        lineHeight: z.number(),
        letterSpacing: z.number(),
        transform: z.enum(['uppercase', 'lowercase', 'capitalize', 'none']),
      }),
      body: z.object({
        size: z.number(),
        weight: z.number(),
        lineHeight: z.number(),
      }),
      meta: z.object({
        size: z.number(),
        weight: z.number(),
        lineHeight: z.number(),
      }),
    }),
  }),
  sections: z.object({
    header: SectionConfigSchema,
    summary: SectionConfigSchema.optional(),
    experience: SectionConfigSchema.optional(),
    education: SectionConfigSchema.optional(),
    skills: SectionConfigSchema.optional(),
    projects: SectionConfigSchema.optional(),
  }),
  lists: z.object({
    style: z.enum(['disc', 'circle', 'square', 'none']),
    indent: z.number(),
    spacing: z.number(),
    bulletSize: z.number(),
  }),
  decorations: z.object({
    sectionDivider: z.object({
      type: z.enum(['line', 'none']),
      thickness: z.number(),
      opacity: z.number().min(0).max(1),
      spacing: z.object({
        before: z.number(),
        after: z.number(),
      }),
    }),
  }),
  footer: z.object({
    enabled: z.boolean(),
    fontScale: z.enum(['meta']),
    alignment: z.enum(['left', 'center', 'right']),
    spacingTop: z.number(),
  }),
});


export type AnalyzeDesignOutput = z.infer<typeof AnalyzeDesignOutputSchema>;

export async function analyzeDesign(input: AnalyzeDesignInput): Promise<AnalyzeDesignOutput> {
  return analyzeDesignFlow(input);
}


const prompt = ai.definePrompt({
  name: 'analyzeResumeDesignPrompt',
  input: {schema: AnalyzeDesignInputSchema},
  output: {schema: AnalyzeDesignOutputSchema},
  prompt: `You are a document layout analysis engine specialized in professional resumes.
Your task is to extract ONLY visual and structural design information.
DO NOT extract or rewrite resume content.
DO NOT infer skills, job titles, or experience.
DO NOT improve or modify text.

You must describe how the resume looks, not what it says.

Analyze the uploaded resume image or PDF page visually.
{{{media url=documentDataUri}}}

Extract the resume’s visual design and layout structure with high precision.

Focus on:
- Page size and margins
- Column structure and alignment
- Section placement and hierarchy
- Typography hierarchy (font sizes, weights, styles)
- Spacing and line height
- Bullet styles and separators
- Header and footer layout
- Visual dividers (lines, boxes, shading)

DO NOT extract resume text content.
DO NOT summarize sections.
DO NOT guess missing information.
If a value cannot be determined confidently, use a reasonable default.

Return the result strictly in the JSON schema defined in the output.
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
    return output;
  }
);
