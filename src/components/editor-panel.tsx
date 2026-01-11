"use client";

import type { AnalyzeResumeOutput } from '@/ai/flows/analyzeResumeFlow';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ATSScorePanel } from './ats-score-panel';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { convertToPdf } from '@/ai/flows/convertToPdf';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

interface EditorPanelProps {
    resume: AnalyzeResumeOutput;
    onResumeChange: (resume: AnalyzeResumeOutput) => void;
}

export function EditorPanel({ resume, onResumeChange }: EditorPanelProps) {
    const { toast } = useToast();
    const [isDownloading, setIsDownloading] = useState(false);

    const handleAnalysisChange = (path: string, value: any) => {
        const keys = path.split('.');
        const newResume = { ...resume };

        let current: any = newResume;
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

        onResumeChange(newResume);
    };

    const handleDownloadPdf = async () => {
        setIsDownloading(true);
        toast({ title: "Generating PDF...", description: "Your resume is being converted to a PDF. This may take a moment." });
        try {
            const previewElement = document.getElementById('resume-preview');
            if (!previewElement) {
                throw new Error("Preview panel not found");
            }
            
            // Temporarily set print styles
            const html2canvas = (await import('html2canvas')).default;
            const canvas = await html2canvas(previewElement as HTMLElement, {
                scale: 2, // Higher scale for better quality
            });

            const imageDataUri = canvas.toDataURL('image/png');

            const { pdfDataUri } = await convertToPdf({ images: [{ dataUri: imageDataUri, filename: 'resume.png' }] });
            
            const link = document.createElement('a');
            link.href = pdfDataUri;
            link.download = 'resume.pdf';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            toast({ title: "Success!", description: "Your PDF has been downloaded." });

        } catch (error) {
            console.error("PDF Generation failed:", error);
            toast({ variant: "destructive", title: "PDF Generation Failed", description: "Could not generate PDF. Please try again." });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="p-4 overflow-y-auto bg-gray-50 border-r h-screen">
             <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Edit & Refine</h2>
                <Button onClick={handleDownloadPdf} disabled={isDownloading}>
                    <Download className="mr-2 h-4 w-4" />
                    {isDownloading ? 'Downloading...' : 'Download PDF'}
                </Button>
            </div>
            
            <Card className="w-full mb-6">
                <CardHeader>
                    <CardTitle>ATS Analysis</CardTitle>
                    <CardDescription>Your resume's score based on ATS best practices. Edit your resume to improve your score.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ATSScorePanel resume={resume} />
                </CardContent>
            </Card>

            <Card className="w-full">
                <CardHeader>
                    <CardTitle>Edit Your Resume</CardTitle>
                    <CardDescription>The AI has parsed your resume. Review and edit the fields below to ensure accuracy.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    <div className="space-y-4">
                        <Label htmlFor="summary" className="text-lg font-semibold">Summary</Label>
                        <Textarea
                            id="summary"
                            value={resume.summary}
                            onChange={(e) => handleAnalysisChange('summary', e.target.value)}
                            className="min-h-[120px]"
                        />
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold">Experience</h3>
                        {resume.experience.map((exp, index) => (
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
                                            <Input placeholder="Start Date" value={exp.startDate} onChange={e => handleAnalysisChange(`experience[${index}].startDate`, e.target.value)} />
                                            <Input placeholder="End Date" value={exp.endDate} onChange={e => handleAnalysisChange(`experience[${index}].endDate`, e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Responsibilities</Label>
                                    <Textarea value={exp.responsibilities.join('\n')} onChange={e => handleAnalysisChange(`experience[${index}].responsibilities`, e.target.value.split('\n'))} className="min-h-[100px]" placeholder="One responsibility per line..."/>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold">Education</h3>
                        {resume.education.map((edu, index) => (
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
                            value={resume.skills.join(', ')}
                            onChange={(e) => handleAnalysisChange('skills', e.target.value.split(',').map(s => s.trim()))}
                            placeholder="Comma-separated skills..."
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}