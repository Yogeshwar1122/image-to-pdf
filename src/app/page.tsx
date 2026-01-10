"use client";

import { useState, useRef, useEffect, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
  UploadCloud,
  X,
  File as FileIcon,
  Download,
  GripVertical,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { convertToPdf } from '@/ai/flows/convertToPdf';

type ImageFile = File & { preview: string };
type Status = 'idle' | 'converting' | 'success' | 'error';

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

export default function Home() {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      images.forEach((image) => URL.revokeObjectURL(image.preview));
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [images, pdfUrl]);

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;

    const newImages = Array.from(files).filter(file => {
      if (ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        return true;
      }
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: `File "${file.name}" is not a supported image type.`,
      });
      return false;
    });

    const imageObjects = newImages.map((file) =>
      Object.assign(file, {
        preview: URL.createObjectURL(file),
      })
    );

    setImages((prevImages) => [...prevImages, ...imageObjects]);
  };

  const handleDragEvents = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
    setIsDragging(false);
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      handleFileSelect(droppedFiles);
    }
  };

  const removeImage = (index: number) => {
    setImages((prevImages) => {
      const newImages = [...prevImages];
      const removedImage = newImages.splice(index, 1);
      URL.revokeObjectURL(removedImage[0].preview);
      return newImages;
    });
  };
  
  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleConvert = async () => {
    setStatus('converting');
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return prev;
        }
        return prev + Math.floor(Math.random() * 5 + 5);
      });
    }, 300);

    try {
      const imagePayload = await Promise.all(
        images.map(async (image) => ({
          dataUri: await fileToDataUri(image),
          filename: image.name,
        }))
      );
      
      const result = await convertToPdf({ images: imagePayload });
      
      setPdfUrl(result.pdfDataUri);
      setStatus('success');
    } catch (error) {
      console.error(error);
      setStatus('error');
      toast({
        variant: "destructive",
        title: "Conversion Failed",
        description: "An unexpected error occurred during PDF conversion.",
      });
    } finally {
        clearInterval(interval);
        setProgress(100);
    }
  };

  const reset = () => {
    setImages([]);
    setStatus('idle');
    setProgress(0);
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
    }
  };
  
  const onDragStart = (e: DragEvent<HTMLDivElement>, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.currentTarget.toString());
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;
    if (draggedIndex !== index) {
      setDragOverIndex(index);
    }
  };
  
  const onDrop = (e: DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;
    
    const reorderedImages = [...images];
    const draggedImage = reorderedImages.splice(draggedIndex, 1)[0];
    reorderedImages.splice(dropIndex, 0, draggedImage);
    
    setImages(reorderedImages);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const onDragLeave = () => {
    setDragOverIndex(null);
  };

  const onDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };


  const renderContent = () => {
    switch (status) {
      case 'converting':
        return (
          <Card className="w-full max-w-2xl text-center">
            <CardHeader>
              <CardTitle>Converting...</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <p>Your document is being prepared. Please wait.</p>
              <Progress value={progress} className="w-full" />
            </CardContent>
          </Card>
        );
      case 'success':
        return (
          <Card className="w-full max-w-2xl text-center">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <CheckCircle className="h-6 w-6 text-accent" />
                Conversion Successful!
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <p>Your PDF is ready for download.</p>
              <div className="flex gap-4">
                <Button onClick={reset} variant="outline">
                  Start Over
                </Button>
                <Button asChild className="bg-accent hover:bg-accent/90">
                  <a href={pdfUrl!} download="converted.pdf">
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      case 'error':
         return (
          <Card className="w-full max-w-2xl text-center">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <AlertCircle className="h-6 w-6 text-destructive" />
                Conversion Failed
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <p>Something went wrong. Please try again.</p>
              <Button onClick={reset}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        );
      case 'idle':
      default:
        return (
          <div className="w-full max-w-6xl space-y-8">
            {images.length === 0 ? (
              <div
                className={cn(
                  'relative w-full rounded-lg border-2 border-dashed border-muted-foreground/50 p-12 text-center hover:border-primary transition-colors cursor-pointer',
                  isDragging && 'border-primary bg-primary/10'
                )}
                onDragEnter={handleDragEvents}
                onDragLeave={handleDragEvents}
                onDragOver={handleDragEvents}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 font-semibold text-lg">Drag & drop images here</p>
                <p className="text-muted-foreground">or click to browse</p>
                <p className="text-xs text-muted-foreground mt-2">Supports: JPG, JPEG, PNG, WEBP, HEIC</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_IMAGE_TYPES.join(',')}
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4" onDragLeave={onDragLeave}>
                  {images.map((image, index) => (
                    <div
                      key={image.name + index}
                      draggable
                      onDragStart={(e) => onDragStart(e, index)}
                      onDragEnd={onDragEnd}
                      onDragOver={(e) => onDragOver(e, index)}
                      onDrop={(e) => onDrop(e, index)}
                      className={cn(
                        'group relative aspect-square rounded-lg border overflow-hidden transition-all duration-300',
                        draggedIndex === index && 'opacity-50 scale-95',
                        dragOverIndex === index && 'ring-2 ring-primary ring-offset-2'
                      )}
                    >
                      <Image
                        src={image.preview}
                        alt={image.name}
                        fill
                        className="object-cover"
                      />
                       <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <GripVertical className="h-8 w-8 text-white cursor-move" />
                      </div>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeImage(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-2 text-white text-xs truncate">
                        {image.name}
                      </div>
                    </div>
                  ))}
                   <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center aspect-square rounded-lg border-2 border-dashed border-muted-foreground/50 hover:border-primary transition-colors"
                  >
                    <UploadCloud className="h-8 w-8 text-muted-foreground" />
                    <span className="mt-2 text-sm">Add more</span>
                  </button>
                </div>
                <div className="flex justify-center pt-4">
                  <Button size="lg" onClick={handleConvert} disabled={status === 'converting'}>
                    {status === 'converting' ? 'Converting...' : `Convert ${images.length} Image${images.length > 1 ? 's' : ''} to PDF`}
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl">
          Image to PDF Converter
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-muted-foreground md:text-xl">
          Easily convert your images into a single, high-quality PDF. Drag, drop, reorder, and convert.
        </p>
      </div>

      <div className="flex justify-center items-start">
        {renderContent()}
      </div>
    </div>
  );
}
