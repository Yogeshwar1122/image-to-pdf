'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { jsPDF } from 'jspdf';
import {type NextRequest} from 'next/server';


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
    const doc = new jsPDF({
      orientation: 'p',
      unit: 'px',
      format: 'a4',
      hotfixes: ['px_scaling'],
    });

    images.forEach((image, index) => {
        if (index > 0) {
            doc.addPage();
        }

        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = doc.internal.pageSize.getHeight();

        const imgProps = doc.getImageProperties(image.dataUri);
        
        let imgWidth = imgProps.width;
        let imgHeight = imgProps.height;

        const widthRatio = pdfWidth / imgWidth;
        const heightRatio = pdfHeight / imgHeight;
        const ratio = Math.min(widthRatio, heightRatio);

        imgWidth = imgWidth * ratio;
        imgHeight = imgHeight * ratio;

        const x = (pdfWidth - imgWidth) / 2;
        const y = (pdfHeight - imgHeight) / 2;
        
        const imageMime = image.dataUri.substring(
          image.dataUri.indexOf(':') + 1,
          image.dataUri.indexOf(';')
        );

        doc.addImage(image.dataUri, imageMime.split('/')[1].toUpperCase(), x, y, imgWidth, imgHeight);
    });
    
    const pdfBase64 = doc.output('datauristring');
    
    return {
      pdfDataUri: pdfBase64,
    };
  }
);
