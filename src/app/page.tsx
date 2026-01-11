"use client";

import { useState, useRef, type DragEvent, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  UploadCloud,
  X,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { extractText } from '@/ai/flows/extractText';
import { analyzeResume, type AnalyzeResumeOutput } from '@/ai/flows/analyzeResumeFlow';
import { analyzeDesign, type AnalyzeDesignOutput } from '@/ai/flows/analyzeDesignFlow';
import { EditorPanel } from '@/components/editor-panel';
import { PreviewPanel } from '@/components/preview-panel';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';


type ImageFile = File & { preview: string };
type Status = 'idle' | 'processing' | 'success' | 'error';
type Step = 'upload' | 'edit' | 'results';


const ACCEPTED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];

const normalizeSections = (sectionsArray: any[]) => {
  const map: Record<string, any> = {};

  for (const section of sectionsArray ?? []) {
    if (!section?.id) continue;
    map[section.id] = {
        ...section,
        spacingAfter: section.spacingAfter ?? 12,
        column: section.column ?? "full",
        allowPageBreakInside: section.allowPageBreakInside ?? false
    };
  }
  return map;
};


export default function Home() {
  const [file, setFile] = useState<ImageFile | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResumeOutput | null>(null);
  const [designAnalysis, setDesignAnalysis] = useState<AnalyzeDesignOutput | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<Status>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<Step>('upload');


  useEffect(() => {
    return () => {
      if (file) {
        URL.revokeObjectURL(file.preview);
      }
    };
  }, [file]);

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;
    
    const selectedFile = selectedFiles[0];

    if (!ACCEPTED_FILE_TYPES.includes(selectedFile.type)) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: `File "${selectedFile.name}" is not a supported image or PDF type.`,
      });
      return;
    }

    const fileObject = Object.assign(selectedFile, {
        preview: selectedFile.type.startsWith('image/') ? URL.createObjectURL(selectedFile) : '/pdf-icon.svg',
    });

    setFile(fileObject);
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

  const removeFile = () => {
    if (file && file.preview.startsWith('blob:')) {
      URL.revokeObjectURL(file.preview);
    }
    setFile(null);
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
    if (!file) return;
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
      const dataUri = await fileToDataUri(file);
      
      const { extractedText: ocrText } = await extractText({ documentDataUri: dataUri });
      setExtractedText(ocrText);
     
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
  
  const handleAnalyze = async () => {
    if (!extractedText || !file) return;
    setAnalysisStatus('processing');
    setAnalysisProgress(0);
    setCurrentStep('results');

    const interval = setInterval(() => {
      setAnalysisProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return prev;
        }
        return prev + Math.floor(Math.random() * 5 + 5);
      });
    }, 500);

    try {
        const dataUri = await fileToDataUri(file);

        // Run content and design analysis in parallel
        const [contentResult, designResult] = await Promise.all([
            analyzeResume({ resumeText: extractedText }),
            analyzeDesign({ documentDataUri: dataUri })
        ]);
        
        setAnalysisResult(contentResult);
        const normalizedDesign = { ...designResult, sections: normalizeSections(designResult.layout.areas.flat().map(area => ({ id: area, ...(designResult.blocks[area] || {}) }))) };
        setDesignAnalysis(designResult);
        setAnalysisStatus('success');
    } catch(error) {
        console.error(error);
        setAnalysisStatus('error');
        toast({
            variant: "destructive",
            title: "Analysis Failed",
            description: "Could not parse the resume. Please check the extracted text and try again.",
        });
    } finally {
        clearInterval(interval);
        setAnalysisProgress(100);
    }
  };


  const reset = () => {
    removeFile();
    setStatus('idle');
    setAnalysisStatus('idle');
    setProgress(0);
    setAnalysisProgress(0);
    setExtractedText('');
    setAnalysisResult(null);
    setDesignAnalysis(null);
    setCurrentStep('upload');
  };
  
  
  const StepIndicator = ({ step, currentStep, title }: { step: Step, currentStep: Step, title: string }) => {
    const steps: Step[] = ['upload', 'edit', 'results'];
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
     <div className="w-full max-w-2xl space-y-8">
            {!file ? (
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
                <div className="flex justify-center">
                    <div
                      className='group relative aspect-square rounded-lg border overflow-hidden transition-all duration-300 w-64 h-64'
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
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeFile()}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-2 text-white text-xs truncate">
                        {file.name}
                      </div>
                    </div>
                </div>
                <div className="flex justify-center pt-4">
                  <Button size="lg" onClick={handleProcess} disabled={status === 'processing' || !file}>
                    {status === 'processing' ? 'Extracting Text...' : `Extract Text`}
                  </Button>
                </div>
              </div>
            )}
          </div>
  );

  const renderEditStep = () => (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Review & Edit Resume Text</CardTitle>
        <CardDescription>
          Below is the text extracted from your resume. Review and edit it as needed before we parse it into sections.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea 
          value={extractedText}
          onChange={(e) => setExtractedText(e.target.value)}
          className="h-96 min-h-[400px] font-mono text-sm"
          placeholder="Extracted resume text will appear here..."
        />
        <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => { setCurrentStep('upload'); setStatus('idle'); setProgress(0); }}>Back</Button>
            <Button onClick={handleAnalyze} disabled={analysisStatus === 'processing'}>
                {analysisStatus === 'processing' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Analyze Resume
            </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderResultsStep = () => {
    if (analysisStatus === 'processing' || !analysisResult || !designAnalysis) {
        return (
            <Card className="w-full max-w-2xl text-center">
              <CardHeader>
                <CardTitle>Analyzing Resume...</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4">
                <p>Parsing content and analyzing design. This may take a moment.</p>
                <Progress value={analysisProgress} className="w-full" />
              </CardContent>
            </Card>
        )
    }
     if (analysisStatus === 'error') {
         return (
          <Card className="w-full max-w-2xl text-center">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <AlertCircle className="h-6 w-6 text-destructive" />
                Analysis Failed
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <p>Something went wrong during analysis. Please try again.</p>
              <Button onClick={reset}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        );
      }


    return (
        <div className="grid grid-cols-1 md:grid-cols-2 h-full w-full max-w-full">
            <EditorPanel resume={analysisResult} onResumeChange={setAnalysisResult} />
            <PreviewPanel content={analysisResult} design={designAnalysis} />
        </div>
    );
  };


  const renderContent = () => {
    if (status === 'processing') {
      return (
        <Card className="w-full max-w-2xl text-center">
          <CardHeader>
            <CardTitle>Extracting Text...</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <p>Your resume is being processed. This may take a moment.</p>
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
              <p>Something went wrong during text extraction. Please try again.</p>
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
      case 'results':
        return renderResultsStep();
      default:
        return renderUploadStep();
    }
  };

  const MainWrapper = ({ children }: { children: React.ReactNode}) => {
    if (currentStep === 'results') {
        return (
            <div className="flex-1 flex flex-col w-full">{children}</div>
        )
    }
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
                    <StepIndicator step="upload" currentStep={currentStep} title="Upload" />
                    <div className="h-px w-12 bg-border"></div>
                    <StepIndicator step="edit" currentStep={currentStep} title="Review" />
                    <div className="h-px w-12 bg-border"></div>
                    <StepIndicator step="results" currentStep={currentStep} title="Edit & Refine" />
                </div>
            </div>
             <div className="flex justify-center items-start">
                {children}
            </div>
        </div>
    )
  }

  return (
    <MainWrapper>
        {renderContent()}
    </MainWrapper>
  );
}
