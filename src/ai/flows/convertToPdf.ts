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

        // jsPDF requires width/height for images. We can get it from the data URI, but it's simpler to just render it.
        // For server-side rendering, we don't have a DOM Image object.
        // We'll approximate or assume a size, but for best results, the client should provide it.
        // For this app, we'll fit the image to the page.
        
        // This is a simplified way to get image properties without a full image parsing library
        const imageMime = image.dataUri.substring(
          image.dataUri.indexOf(':') + 1,
          image.dataUri.indexOf(';')
        );
        
        // Let jsPDF determine dimensions by fitting to page
        const imgProps = doc.getImageProperties(image.dataUri);
        const widthRatio = pdfWidth / imgProps.width;
        const heightRatio = pdfHeight / imgProps.height;
        const ratio = Math.min(widthRatio, heightRatio);

        const imgWidth = imgProps.width * ratio;
        const imgHeight = imgProps.height * ratio;

        const x = (pdfWidth - imgWidth) / 2;
        const y = (pdfHeight - imgHeight) / 2;

        doc.addImage(image.dataUri, imageMime.split('/')[1].toUpperCase(), x, y, imgWidth, imgHeight);
    });
    
    const pdfBase64 = doc.output('datauristring', { filename: 'converted.pdf' });
    
    return {
      pdfDataUri: pdfBase64,
    };
  }
);
