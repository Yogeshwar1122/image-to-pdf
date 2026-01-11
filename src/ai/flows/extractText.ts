'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ExtractTextInputSchema = z.object({
  documentDataUri: z
    .string()
    .describe(
      "A document (image or PDF), as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'"
    ),
});
export type ExtractTextInput = z.infer<typeof ExtractTextInputSchema>;

const ExtractTextOutputSchema = z.object({
  extractedText: z.string().describe('The full text content extracted from the document.'),
});
export type ExtractTextOutput = z.infer<typeof ExtractTextOutputSchema>;

export async function extractText(input: ExtractTextInput): Promise<ExtractTextOutput> {
  return extractTextFlow(input);
}

const extractTextFlow = ai.defineFlow(
  {
    name: 'extractTextFlow',
    inputSchema: ExtractTextInputSchema,
    outputSchema: ExtractTextOutputSchema,
  },
  async ({ documentDataUri }) => {
    const mimeType = documentDataUri.substring(documentDataUri.indexOf(':') + 1, documentDataUri.indexOf(';'));
    const base64Data = documentDataUri.split(',')[1];

    const response = await ai.generate({
      model: 'googleai/gemini-1.5-flash',
      prompt: [
        {text: 'You are an expert at Optical Character Recognition (OCR). Extract all text from the following document. Maintain the original formatting as much as possible.'},
        {media: {
            url: documentDataUri,
          }
        }
      ],
    });

    return {
      extractedText: response.text,
    };
  }
);
