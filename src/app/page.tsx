"use client";

import { useState, useRef, useEffect, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  UploadCloud,
  X,
  GripVertical,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { extractText } from '@/ai/flows/extractText';

type ImageFile = File & { preview: string };
type Status = 'idle' | 'processing' | 'success' | 'error';
type Step = 'upload' | 'edit' | 'analyze' | 'results';


const ACCEPTED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];

export default function Home() {
  const [files, setFiles] = useState<ImageFile[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<Step>('upload');


  useEffect(() => {
    return () => {
      files.forEach((file) => URL.revokeObjectURL(file.preview));
    };
  }, [files]);

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles = Array.from(selectedFiles).filter(file => {
      if (ACCEPTED_FILE_TYPES.includes(file.type)) {
        // For this flow, we only want one file at a time.
        if (files.length + 1 > 1) {
          toast({
            variant: "destructive",
            title: "One file at a time",
            description: "Please upload a single resume document for analysis.",
          });
          return false;
        }
        return true;
      }
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: `File "${file.name}" is not a supported image or PDF type.`,
      });
      return false;
    });

    const fileObjects = newFiles.map((file) =>
      Object.assign(file, {
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : '/pdf-icon.svg',
      })
    );

    setFiles((prevFiles) => [...prevFiles, ...fileObjects]);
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

  const removeFile = (index: number) => {
    setFiles((prevFiles) => {
      const newFiles = [...prevFiles];
      const removedFile = newFiles.splice(index, 1);
      if (removedFile[0].preview.startsWith('blob:')) {
        URL.revokeObjectURL(removedFile[0].preview);
      }
      return newFiles;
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

  const handleProcess = async () => {
    if (files.length === 0) return;
    setStatus('processing');
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return prev;
        }
        return prev + Math.floor(Math.random() * 5 + 5);
      });
    }, 500);
    
    try {
      const file = files[0];
      const dataUri = await fileToDataUri(file);
      
      const result = await extractText({ documentDataUri: dataUri });
      setExtractedText(result.extractedText);
     
      setStatus('success');
      setCurrentStep('edit');

    } catch (error) {
      console.error(error);
      setStatus('error');
      toast({
        variant: "destructive",
        title: "Processing Failed",
        description: "An unexpected error occurred during text extraction.",
      });
    } finally {
        clearInterval(interval);
        setProgress(100);
    }
  };

  const reset = () => {
    setFiles([]);
    setStatus('idle');
    setProgress(0);
    setExtractedText('');
    setCurrentStep('upload');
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
    
    const reorderedFiles = [...files];
    const draggedFile = reorderedFiles.splice(draggedIndex, 1)[0];
    reorderedFiles.splice(dropIndex, 0, draggedFile);
    
    setFiles(reorderedFiles);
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

  const StepIndicator = ({ step, currentStep, title }: { step: Step, currentStep: Step, title: string }) => {
    const steps: Step[] = ['upload', 'edit', 'analyze', 'results'];
    const stepIndex = steps.indexOf(step);
    const currentIndex = steps.indexOf(currentStep);
    const isCompleted = stepIndex < currentIndex;
    const isActive = step === currentStep;

    return (
      <div className="flex items-center gap-4">
        <div className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full",
          isCompleted ? "bg-primary text-primary-foreground" :
          isActive ? "bg-primary/20 text-primary border-2 border-primary" :
          "bg-muted text-muted-foreground"
        )}>
          {isCompleted ? <CheckCircle className="h-5 w-5" /> : stepIndex + 1}
        </div>
        <span className={cn(
          "font-medium",
          isActive ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
        )}>{title}</span>
      </div>
    );
  };

  const renderUploadStep = () => (
     <div className="w-full max-w-6xl space-y-8">
            {files.length === 0 ? (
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
                <p className="mt-4 font-semibold text-lg">Drag & drop your resume here</p>
                <p className="text-muted-foreground">or click to browse</p>
                <p className="text-xs text-muted-foreground mt-2">Supports: PDF, JPG, PNG, WEBP, HEIC</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_TYPES.join(',')}
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" onDragLeave={onDragLeave}>
                  {files.map((file, index) => (
                    <div
                      key={file.name + index}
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
                        src={file.preview}
                        alt={file.name}
                        fill
                        className={cn(
                          "object-cover",
                           file.type === 'application/pdf' && "object-contain p-4"
                        )}
                      />
                       <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <GripVertical className="h-8 w-8 text-white cursor-move" />
                      </div>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-2 text-white text-xs truncate">
                        {file.name}
                      </div>
                    </div>
                  ))}
                   {files.length < 1 && <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center aspect-square rounded-lg border-2 border-dashed border-muted-foreground/50 hover:border-primary transition-colors"
                  >
                    <UploadCloud className="h-8 w-8 text-muted-foreground" />
                    <span className="mt-2 text-sm">Add more</span>
                  </button>}
                </div>
                <div className="flex justify-center pt-4">
                  <Button size="lg" onClick={handleProcess} disabled={status === 'processing' || files.length === 0}>
                    {status === 'processing' ? 'Processing...' : `Process Resume`}
                  </Button>
                </div>
              </div>
            )}
          </div>
  );

  const renderEditStep = () => (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Step 2: Review & Edit Resume</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground">
          Below is the text extracted from your resume. Review and edit it as needed before proceeding to analysis.
        </p>
        <Textarea 
          value={extractedText}
          onChange={(e) => setExtractedText(e.target.value)}
          className="h-96 min-h-[400px] font-mono text-sm"
          placeholder="Extracted resume text will appear here..."
        />
        <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setCurrentStep('upload')}>Back</Button>
            <Button onClick={() => setCurrentStep('analyze')}>Save and Continue</Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderContent = () => {
    if (status === 'processing') {
      return (
        <Card className="w-full max-w-2xl text-center">
          <CardHeader>
            <CardTitle>Extracting Text...</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <p>Your resume is being analyzed. This may take a moment.</p>
            <Progress value={progress} className="w-full" />
          </CardContent>
        </Card>
      );
    }
     if (status === 'error') {
         return (
          <Card className="w-full max-w-2xl text-center">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <AlertCircle className="h-6 w-6 text-destructive" />
                Processing Failed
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
      }
    
    switch (currentStep) {
      case 'upload':
        return renderUploadStep();
      case 'edit':
        return renderEditStep();
      case 'analyze':
        return <Card className="w-full max-w-4xl p-6"><CardTitle>Step 3: Analyze with Job Description (Not Implemented)</CardTitle></Card>;
      case 'results':
        return <Card className="w-full max-w-4xl p-6"><CardTitle>Step 4: View Results (Not Implemented)</CardTitle></Card>;
      default:
        return renderUploadStep();
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl">
          ATS Resume Analyzer
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-muted-foreground md:text-xl">
          Upload your resume to get an ATS-friendly analysis and keyword optimization suggestions.
        </p>
      </div>

       <div className="flex justify-center mb-12">
          <div className="flex items-center space-x-8 p-4 rounded-lg bg-card border">
            <StepIndicator step="upload" currentStep={currentStep} title="Upload Resume" />
            <div className="h-px w-12 bg-border"></div>
            <StepIndicator step="edit" currentStep={currentStep} title="Review & Edit" />
            <div className="h-px w-12 bg-border"></div>
            <StepIndicator step="analyze" currentStep={currentStep} title="Analyze" />
             <div className="h-px w-12 bg-border"></div>
            <StepIndicator step="results" currentStep={currentStep} title="Results" />
          </div>
       </div>

      <div className="flex justify-center items-start">
        {renderContent()}
      </div>
    </div>
  );
}
