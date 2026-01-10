"use client";

import { useState, useRef, useEffect, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import {
  UploadCloud,
  X,
  GripVertical,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { extractText } from '@/ai/flows/extractText';
import { analyzeResume, type AnalyzeResumeOutput } from '@/ai/flows/analyzeResumeFlow';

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
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResumeOutput | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<Status>('idle');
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
  
  const handleAnalyze = async () => {
    if (!extractedText) return;
    setAnalysisStatus('processing');
    try {
        const result = await analyzeResume({ resumeText: extractedText });
        setAnalysisResult(result);
        setAnalysisStatus('success');
        setCurrentStep('analyze');
    } catch(error) {
        console.error(error);
        setAnalysisStatus('error');
        toast({
            variant: "destructive",
            title: "Analysis Failed",
            description: "Could not parse the resume text. Please check the text and try again.",
        });
    }
  };


  const reset = () => {
    setFiles([]);
    setStatus('idle');
    setAnalysisStatus('idle');
    setProgress(0);
    setExtractedText('');
    setAnalysisResult(null);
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
  
  const handleAnalysisChange = (path: string, value: any) => {
    if (!analysisResult) return;
    
    const keys = path.split('.');
    setAnalysisResult(prev => {
      const newState = { ...prev! };
      let current: any = newState;
      for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        const match = key.match(/(\w+)\[(\d+)\]/); // Handle array indices like 'experience[0]'
        if (match) {
          current = current[match[1]][parseInt(match[2])];
        } else {
          current = current[key];
        }
      }
      const finalKey = keys[keys.length - 1];
      const match = finalKey.match(/(\w+)\[(\d+)\]/);
      if (match) {
        current[match[1]][parseInt(match[2])] = value;
      } else {
        current[finalKey] = value;
      }
      
      return newState;
    });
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
        <CardTitle>Step 2: Review & Edit Resume Text</CardTitle>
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
            <Button variant="outline" onClick={() => setCurrentStep('upload')}>Back</Button>
            <Button onClick={handleAnalyze} disabled={analysisStatus === 'processing'}>
                {analysisStatus === 'processing' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Parse & Continue
            </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderAnalyzeStep = () => {
    if (!analysisResult) return (
        <Card className="w-full max-w-4xl p-6">
            <CardTitle>Error</CardTitle>
            <CardContent><p>No analysis data found. Please go back and try again.</p></CardContent>
        </Card>
    );

    return (
        <Card className="w-full max-w-4xl">
            <CardHeader>
                <CardTitle>Step 3: Fine-Tune Your Resume</CardTitle>
                <CardDescription>The AI has parsed your resume into sections. Review and edit the fields below to ensure accuracy.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                <div className="space-y-4">
                    <Label htmlFor="summary" className="text-lg font-semibold">Summary</Label>
                    <Textarea 
                        id="summary"
                        value={analysisResult.summary}
                        onChange={(e) => handleAnalysisChange('summary', e.target.value)}
                        className="min-h-[120px]"
                    />
                </div>

                <div className="space-y-6">
                    <h3 className="text-lg font-semibold">Experience</h3>
                    {analysisResult.experience.map((exp, index) => (
                        <div key={index} className="space-y-4 rounded-md border p-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor={`exp-title-${index}`}>Job Title</Label>
                                    <Input id={`exp-title-${index}`} value={exp.jobTitle} onChange={e => handleAnalysisChange(`experience[${index}].jobTitle`, e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor={`exp-company-${index}`}>Company</Label>
                                    <Input id={`exp-company-${index}`} value={exp.company} onChange={e => handleAnalysisChange(`experience[${index}].company`, e.target.value)} />
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor={`exp-location-${index}`}>Location</Label>
                                    <Input id={`exp-location-${index}`} value={exp.location} onChange={e => handleAnalysisChange(`experience[${index}].location`, e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Dates</Label>
                                    <div className="flex gap-2">
                                         <Input value={exp.startDate} onChange={e => handleAnalysisChange(`experience[${index}].startDate`, e.target.value)} />
                                         <Input value={exp.endDate} onChange={e => handleAnalysisChange(`experience[${index}].endDate`, e.target.value)} />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Responsibilities</Label>
                                <Textarea value={exp.responsibilities.join('\n')} onChange={e => handleAnalysisChange(`experience[${index}].responsibilities`, e.target.value.split('\n'))} className="min-h-[100px]" />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="space-y-6">
                    <h3 className="text-lg font-semibold">Education</h3>
                    {analysisResult.education.map((edu, index) => (
                         <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-md border p-4">
                            <div className="space-y-2">
                                <Label htmlFor={`edu-degree-${index}`}>Degree</Label>
                                <Input id={`edu-degree-${index}`} value={edu.degree} onChange={e => handleAnalysisChange(`education[${index}].degree`, e.target.value)} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor={`edu-school-${index}`}>School</Label>
                                <Input id={`edu-school-${index}`} value={edu.school} onChange={e => handleAnalysisChange(`education[${index}].school`, e.target.value)} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor={`edu-grad-date-${index}`}>Graduation Date</Label>
                                <Input id={`edu-grad-date-${index}`} value={edu.graduationDate} onChange={e => handleAnalysisChange(`education[${index}].graduationDate`, e.target.value)} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor={`edu-location-${index}`}>Location</Label>
                                <Input id={`edu-location-${index}`} value={edu.location} onChange={e => handleAnalysisChange(`education[${index}].location`, e.target.value)} />
                            </div>
                        </div>
                    ))}
                </div>
                 <div className="space-y-4">
                    <Label htmlFor="skills" className="text-lg font-semibold">Skills</Label>
                    <Textarea 
                        id="skills"
                        value={analysisResult.skills.join(', ')}
                        onChange={(e) => handleAnalysisChange('skills', e.target.value.split(',').map(s => s.trim()))}
                        placeholder="Comma-separated skills..."
                    />
                </div>


                <div className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" onClick={() => setCurrentStep('edit')}>Back</Button>
                    <Button onClick={() => setCurrentStep('results')}>See My Score</Button>
                </div>
            </CardContent>
        </Card>
    );
  };
  
  const renderResultsStep = () => {
    if (!analysisResult) return null;
    
    return (
       <Card className="w-full max-w-4xl p-6">
            <CardHeader>
                <CardTitle>Step 4: View Results (Not Implemented)</CardTitle>
                 <CardDescription>Initial ATS Score: {analysisResult.atsScore}/100. Feedback: {analysisResult.feedback}</CardDescription>
            </CardHeader>
           <CardContent>
                <p>The final keyword matching and detailed scoring UI will be implemented next.</p>
                 <div className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" onClick={() => setCurrentStep('analyze')}>Back</Button>
                    <Button onClick={reset}>Start Over</Button>
                </div>
           </CardContent>
       </Card>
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
        return renderAnalyzeStep();
      case 'results':
        return renderResultsStep();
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
