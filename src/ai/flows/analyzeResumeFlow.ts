'use server';
/**
 * @fileOverview A flow for analyzing a resume.
 *
 * - analyzeResume - A function that handles resume analysis.
 * - AnalyzeResumeInput - The input type for the analyzeResume function.
 * - AnalyzeResumeOutput - The return type for the analyzeResume function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';


const AnalyzeResumeInputSchema = z.object({
  resumeText: z.string().describe('The full text content of the resume to be analyzed.'),
});
export type AnalyzeResumeInput = z.infer<typeof AnalyzeResumeInputSchema>;

const ExperienceSchema = z.object({
  jobTitle: z.string(),
  company: z.string(),
  location: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  responsibilities: z.array(z.string()),
});

const EducationSchema = z.object({
  degree: z.string(),
  school: z.string(),
  location: z.string(),
  graduationDate: z.string(),
});

const AnalyzeResumeOutputSchema = z.object({
  summary: z.string().describe('A brief professional summary from the resume.'),
  experience: z.array(ExperienceSchema).describe('A list of professional experiences.'),
  education: z.array(EducationSchema).describe('A list of educational qualifications.'),
  skills: z.array(z.string()).describe('A list of skills.'),
  atsScore: z.number().min(0).max(100).describe('An estimated ATS score from 0 to 100, based on clarity, format, and use of keywords.'),
  feedback: z.string().describe('General feedback on the resume\'s ATS friendliness.'),
});
export type AnalyzeResumeOutput = z.infer<typeof AnalyzeResumeOutputSchema>;


export async function analyzeResume(input: AnalyzeResumeInput): Promise<AnalyzeResumeOutput> {
  return analyzeResumeFlow(input);
}


const prompt = ai.definePrompt({
  name: 'analyzeResumePrompt',
  input: {schema: AnalyzeResumeInputSchema},
  output: {schema: AnalyzeResumeOutputSchema},
  prompt: `You are an expert resume analyzer for Applicant Tracking Systems (ATS).
Your task is to parse the following resume text into a structured JSON format.
Also, provide an initial ATS-friendliness score and brief feedback based on the resume's structure and content.

Resume Text:
{{{resumeText}}}
`,
});

const analyzeResumeFlow = ai.defineFlow(
  {
    name: 'analyzeResumeFlow',
    inputSchema: AnalyzeResumeInputSchema,
    outputSchema: AnalyzeResumeOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Failed to analyze resume.');
    }
    return output;
  }
);
