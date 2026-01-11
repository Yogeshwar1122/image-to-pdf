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

const AnalyzeDesignOutputSchema = z.object({
  page: z.object({
    size: z.enum(["A4", "Letter", "Unknown"]),
    orientation: z.enum(["portrait", "landscape"]),
    margins: z.object({
      top: z.number().nullable(),
      right: z.number().nullable(),
      bottom: z.number().nullable(),
      left: z.number().nullable(),
    }),
  }),
  layout: z.object({
    type: z.enum(["single-column", "two-column", "mixed"]),
    columnCount: z.number(),
    columns: z.array(z.object({
      position: z.enum(["left", "right", "center"]),
      widthPercent: z.number().nullable(),
      contentFlow: z.literal("top-to-bottom"),
    })),
  }),
  header: z.object({
    alignment: z.enum(["left", "center", "right"]),
    fontSize: z.number().nullable(),
    fontWeight: z.enum(["regular", "bold", "semi-bold"]),
    textTransform: z.enum(["uppercase", "titlecase", "none"]),
    spacingBelow: z.number().nullable(),
  }),
  sections: z.array(z.object({
    name: z.string().describe("section-identifier"),
    position: z.enum(["left", "right", "full-width"]),
    titleStyle: z.object({
      fontSize: z.number().nullable(),
      fontWeight: z.enum(["regular", "bold", "semi-bold"]),
      textTransform: z.enum(["uppercase", "titlecase", "none"]),
    }),
    contentStyle: z.object({
      fontSize: z.number().nullable(),
      lineHeight: z.number().nullable(),
      paragraphSpacing: z.number().nullable(),
    }),
    divider: z.object({
      type: z.enum(["none", "line", "box", "shading"]),
      thickness: z.number().nullable(),
    }),
  })),
  typography: z.object({
    primaryFont: z.enum(["serif", "sans-serif", "monospace", "unknown"]),
    secondaryFont: z.enum(["serif", "sans-serif", "monospace", "unknown"]),
    baseFontSize: z.number().nullable(),
  }),
  lists: z.object({
    bulletType: z.enum(["dot", "dash", "square", "none"]),
    indent: z.number().nullable(),
    spacing: z.number().nullable(),
  }),
  footer: z.object({
    present: z.boolean(),
    alignment: z.enum(["left", "center", "right", "none"]),
    fontSize: z.number().nullable(),
  }),
  confidenceScore: z.number(),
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
If a value cannot be determined confidently, use null.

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
