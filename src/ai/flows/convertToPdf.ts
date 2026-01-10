'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { jsPDF } from 'jspdf';

const ConvertToPdfInputSchema = z.object({
  images: z.array(z.object({
    dataUri: z.string().describe("A photo of a plant, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
    filename: z.string(),
  })),
});
export type ConvertToPdfInput = z.infer<typeof ConvertToPdfInputSchema>;

const ConvertToPdfOutputSchema = z.object({
  pdfDataUri: z.string(),
});
export type ConvertToPdfOutput = z.infer<typeof ConvertToPdfOutputSchema>;


export async function convertToPdf(input: ConvertToPdfInput): Promise<ConvertToPdfOutput> {
    return convertToPdfFlow(input);
}


const convertToPdfFlow = ai.defineFlow(
  {
    name: 'convertToPdfFlow',
    inputSchema: ConvertToPdfInputSchema,
    outputSchema: ConvertToPdfOutputSchema,
  },
  async ({ images }) => {
    const doc = new jsPDF();

    images.forEach((image, index) => {
        if (index > 0) {
            doc.addPage();
        }
        const img = new Image();
        img.src = image.dataUri;
        const imgProps = doc.getImageProperties(image.dataUri);
        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = doc.internal.pageSize.getHeight();
        const widthRatio = pdfWidth / imgProps.width;
        const heightRatio = pdfHeight / imgProps.height;
        const ratio = Math.min(widthRatio, heightRatio);
        const imgWidth = imgProps.width * ratio;
        const imgHeight = imgProps.height * ratio;
        const x = (pdfWidth - imgWidth) / 2;
        const y = (pdfHeight - imgHeight) / 2;
        doc.addImage(image.dataUri, imgProps.fileType, x, y, imgWidth, imgHeight);
    });
    
    const pdfDataUri = doc.output('datauristring');
    
    return {
      pdfDataUri,
    };
  }
);
