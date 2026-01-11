"use client";

import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";
import type { AnalyzeDesignOutput } from "@/ai/flows/analyzeDesignFlow";
import { ResumeRenderer } from './resume-renderer';

interface PreviewPanelProps {
    content: AnalyzeResumeOutput;
    design: AnalyzeDesignOutput;
}

export function PreviewPanel({ content, design }: PreviewPanelProps) {
    return (
        <div className="bg-gray-100 p-6 overflow-y-auto h-screen">
             <div id="resume-preview">
                <ResumeRenderer content={content} design={design} />
             </div>
        </div>
    );
}
