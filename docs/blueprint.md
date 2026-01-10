# **App Name**: Cloud Convert

## Core Features:

- Image Upload and Order: Allow users to upload multiple images (JPG, JPEG, PNG, WEBP, HEIC) via drag-and-drop, and reorder them visually before conversion.
- Firebase Storage Integration: Images are temporarily stored in Firebase Storage, organized by user and session for security and cleanup.
- PDF Conversion via Cloud Function: Utilize a Firebase Cloud Function to process images server-side, convert them to PDF, and store the output in Firebase Storage.
- Image Processing: The server side will use the 'sharp' tool to perform autorotation, resizing, and other processing steps
- Output Generation: Generate PDFs and store them in the database. Generate links that allow the user to directly download PDFs from the database
- Download Link: Provide the user with a signed URL to download the generated PDF from Firebase Storage.
- Scheduled Cleanup: Implement a scheduled Cloud Function to automatically delete temporary image files from Firebase Storage to prevent storage bloat.

## Style Guidelines:

- Primary color: Deep sky blue (#00BFFF), representing the cloud-based nature of the app and conveying reliability. Convert this HSL color (210, 100, 50) to hex code.
- Background color: Light gray (#F0F0F0), providing a clean and neutral backdrop for the image conversion process. Convert this HSL color (0, 0, 94) to hex code.
- Accent color: Lime green (#32CD32) to indicate success or actionable items, such as the download button. Convert this HSL color (120, 63, 50) to hex code.
- Font: 'Inter', a sans-serif font for clear and modern readability.
- Use simple, flat icons for upload, download, and reordering actions.
- Clean and intuitive layout with a focus on drag-and-drop functionality for image reordering.
- Subtle progress animations during image processing and PDF generation to enhance user experience.