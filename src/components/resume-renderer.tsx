"use client";

import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";
import type { AnalyzeDesignOutput } from "@/ai/flows/analyzeDesignFlow";
import { cn } from '@/lib/utils';
import React from "react";
import Image from 'next/image';

interface ResumeRendererProps {
    content: AnalyzeResumeOutput;
    design: AnalyzeDesignOutput;
}

const fontWeightMap: {[key: number]: string} = {
    100: "font-thin",
    200: "font-extralight",
    300: "font-light",
    400: "font-normal",
    500: "font-medium",
    600: "font-semibold",
    700: "font-bold",
    800: "font-extrabold",
    900: "font-black",
}

const Section = ({ id, content, design }: { id: string, content: any, design: AnalyzeDesignOutput }) => {
    const block = design.blocks[id];
    if (!content || !block) return null;

    const blockStyle = {
        gridArea: id,
        paddingTop: `${block.spacingBefore || 0}pt`,
        paddingBottom: `${block.spacingAfter || 0}pt`,
    };

    if (block.type === 'image') {
        const photoBlock = design.blocks.photo;
        return (
            <div style={blockStyle}>
                {photoBlock && (
                    <Image
                        src="https://picsum.photos/seed/1/200/200"
                        alt="Profile Photo"
                        width={photoBlock.width || 96}
                        height={photoBlock.height || 96}
                        style={{ 
                            borderRadius: `${photoBlock.borderRadius || 0}px`,
                            objectFit: (photoBlock.objectFit as any) || 'cover',
                        }}
                    />
                )}
            </div>
        );
    }
    
    // Fallback for text-based sections
    return (
        <div style={blockStyle}>
            <h2 className={cn(
                // these are examples, would need to map from designJSON
                "text-lg font-bold uppercase"
            )}
            >
                {id}
            </h2>
            {id === 'experience' && content.map((exp: any, index: number) => (
                <div key={index} className="mt-2">
                    <p className="font-semibold">{exp.jobTitle} at {exp.company}</p>
                    <p className="text-sm text-gray-600">{exp.startDate} - {exp.endDate} | {exp.location}</p>
                    <ul className="list-disc pl-5 mt-1">
                        {exp.responsibilities.map((r:string, i:number) => <li key={i}>{r}</li>)}
                    </ul>
                </div>
            ))}
             {id === 'projects' && content.map((proj: any, index: number) => (
                <div key={index} className="mt-2">
                    <p className="font-semibold">{proj.name}</p>
                </div>
            ))}
            {id === 'skills' && (
                <div className="mt-2 space-y-2">
                    {content.map((skill: string, index: number) => (
                        <div key={index}>
                           <p className="font-medium">{skill}</p>
                           {/* Example progress bar */}
                           <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                               <div className="bg-primary h-1.5 rounded-full" style={{width: `${Math.random() * 50 + 50}%`}}></div>
                           </div>
                        </div>
                    ))}
                </div>
            )}

        </div>
    );
};


export function ResumeRenderer({ content, design }: ResumeRendererProps) {
    if (!content || !design || !design.layout || !design.blocks) {
        return <div className="bg-white shadow-lg p-8" style={{ width: '8.5in', height: '11in' }}>Loading or invalid design...</div>;
    }
    
    const pageStyle: React.CSSProperties = {
        width: '8.5in',
        minHeight: '11in',
        backgroundColor: 'white',
        padding: '40pt 36pt', // Example padding
    };
    
    const gridStyle: React.CSSProperties = {
        display: 'grid',
        gridTemplateColumns: design.layout.columns.map(c => `${c * 100}%`).join(' '),
        gridTemplateAreas: design.layout.areas.map(row => `"${row.join(' ')}"`).join('\n'),
        gap: `${design.layout.rowGap || 0}px ${design.layout.columnGap || 0}px`,
    };

    return (
        <div style={pageStyle}>
            <div style={gridStyle}>
                {Object.keys(design.blocks).map(id => (
                    <Section key={id} id={id} content={content[id as keyof AnalyzeResumeOutput] || (id === 'photo' ? true : undefined)} design={design} />
                ))}
            </div>
        </div>
    );
}
