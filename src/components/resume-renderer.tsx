"use client";

import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";
import type { AnalyzeDesignOutput } from "@/ai/flows/analyzeDesignFlow";
import { cn } from '@/lib/utils';
import React from "react";

interface ResumeRendererProps {
    content: AnalyzeResumeOutput;
    design: AnalyzeDesignOutput;
}

const fontMap = {
    "serif": "font-serif",
    "sans-serif": "font-sans",
    "monospace": "font-mono",
    "unknown": "font-sans",
};

const fontWeightMap = {
    "regular": "font-normal",
    "bold": "font-bold",
    "semi-bold": "font-semibold",
}

const textAlignMap = {
    "left": "text-left",
    "center": "text-center",
    "right": "text-right",
    "none": "text-left",
}

const textTransformMap = {
    "uppercase": "uppercase",
    "titlecase": "capitalize",
    "none": "normal-case",
}

const getFontFamily = (fontName: string | undefined) => {
    switch (fontName) {
        case 'serif': return 'Lora, serif';
        case 'sans-serif': return 'Inter, sans-serif';
        case 'monospace': return 'monospace';
        default: return 'Inter, sans-serif';
    }
}


function SectionPreview({ sectionContent, sectionDesign }: { sectionContent: any, sectionDesign: any }) {
    if (!sectionContent || sectionContent.items.length === 0) return null;

    const titleStyle = {
        fontSize: sectionDesign?.titleStyle?.fontSize ? `${sectionDesign.titleStyle.fontSize}px` : undefined,
        fontWeight: sectionDesign?.titleStyle?.fontWeight,
        textTransform: sectionDesign?.titleStyle?.textTransform,
    };
    
    const contentStyle = {
        fontSize: sectionDesign?.contentStyle?.fontSize ? `${sectionDesign.contentStyle.fontSize}px` : undefined,
        lineHeight: sectionDesign?.contentStyle?.lineHeight || undefined,
    }
    
    const dividerStyle = {
        borderBottomWidth: sectionDesign?.divider?.type === 'line' ? (sectionDesign.divider.thickness || 1) : 0,
    }

    return (
        <div className="mb-6">
            <h2 
                className={cn(
                    "pb-1 mb-2 tracking-widest",
                    fontWeightMap[titleStyle.fontWeight as keyof typeof fontWeightMap],
                    textTransformMap[titleStyle.textTransform as keyof typeof textTransformMap],
                )}
                style={{ fontSize: titleStyle.fontSize, ...dividerStyle }}
            >
                {sectionContent.title}
            </h2>
            <div style={{ fontSize: contentStyle.fontSize, lineHeight: contentStyle.lineHeight }}>
                {sectionContent.type === 'experience' && sectionContent.items.map((item: any, index: number) => (
                    <div key={index} className="mb-4">
                        <div className="flex justify-between items-baseline">
                            <h3 className="text-lg font-semibold">{item.jobTitle}</h3>
                            <p className="text-sm text-gray-600">{item.startDate} – {item.endDate}</p>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <p className="font-medium">{item.company}</p>
                            <p className="text-sm text-gray-600">{item.location}</p>
                        </div>
                        <ul className="list-disc pl-5 mt-1 space-y-1">
                            {item.responsibilities.map((resp: string, rIndex: number) => (
                                <li key={rIndex}>{resp}</li>
                            ))}
                        </ul>
                    </div>
                ))}
                {sectionContent.type === 'education' && sectionContent.items.map((item: any, index: number) => (
                    <div key={index} className="mb-3">
                        <div className="flex justify-between items-baseline">
                            <h3 className="text-lg font-semibold">{item.degree}</h3>
                            <p className="text-sm text-gray-600">{item.graduationDate}</p>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <p className="font-medium">{item.school}</p>
                            <p className="text-sm text-gray-600">{item.location}</p>
                        </div>
                    </div>
                ))}
                {sectionContent.type === 'skills' && (
                    <p>{sectionContent.items.join(' · ')}</p>
                )}
            </div>
        </div>
    )
}

export function ResumeRenderer({ content, design }: ResumeRendererProps) {
    
    // Placeholder for name/contact until it's in the content schema
    const getHeaderFromExperience = () => {
        if (content.experience && content.experience.length > 0) {
            return {
                name: "Your Name",
                title: content.experience[0].jobTitle,
                location: content.experience[0].location
            }
        }
        return { name: "Your Name", title: "Professional", location: "Your Location" };
    }
    const headerContent = getHeaderFromExperience();

    const sections = [
        { id: 'experience', type: 'experience', title: 'Experience', items: content.experience },
        { id: 'education', type: 'education', title: 'Education', items: content.education },
        { id: 'skills', type: 'skills', title: 'Skills', items: content.skills },
    ];
    
    const pageStyle = {
        fontFamily: getFontFamily(design.typography?.primaryFont),
        fontSize: design.typography?.baseFontSize ? `${design.typography.baseFontSize}px` : '11px',
        paddingTop: design.page?.margins?.top ? `${design.page.margins.top}px` : '1in',
        paddingBottom: design.page?.margins?.bottom ? `${design.page.margins.bottom}px` : '1in',
        paddingLeft: design.page?.margins?.left ? `${design.page.margins.left}px` : '1in',
        paddingRight: design.page?.margins?.right ? `${design.page.margins.right}px` : '1in',
    };
    
    const headerStyle = {
       fontSize: design.header?.fontSize ? `${design.header.fontSize}px` : undefined,
       marginBottom: design.header?.spacingBelow ? `${design.header.spacingBelow}px` : undefined,
    }

    const findSectionDesign = (name: string) => {
        return design.sections?.find(s => s.name.toLowerCase().includes(name));
    }

    return (
        <div 
            className="bg-white shadow-lg max-w-[8.5in] min-h-[11in] mx-auto text-gray-800"
            style={pageStyle}
        >
            <div 
                className={cn(
                    "mb-8",
                    textAlignMap[design.header.alignment]
                )}
                style={headerStyle}
             >
                <h1 className={cn(
                    "tracking-wider",
                    fontWeightMap[design.header.fontWeight as keyof typeof fontWeightMap],
                    textTransformMap[design.header.textTransform as keyof typeof textTransformMap]
                    )}
                    style={{ fontSize: headerStyle.fontSize }}
                >
                    {headerContent.name}
                </h1>
                <p className="text-lg font-medium text-gray-600">{headerContent.title}</p>
                <div className="flex justify-center gap-4 text-sm mt-2">
                    <span>{headerContent.location}</span>
                    <span>·</span>
                    <span>your.email@email.com</span>
                    <span>·</span>
                    <span>(555) 123-4567</span>
                </div>
            </div>

            {content.summary && (
                <div className="mb-6">
                    <h2 className="text-xl font-bold border-b-2 border-gray-300 pb-1 mb-2 uppercase tracking-widest">Summary</h2>
                    <p className="text-sm">{content.summary}</p>
                </div>
            )}
            
            {sections.map(sec => (
                <SectionPreview 
                    key={sec.id} 
                    sectionContent={sec}
                    sectionDesign={findSectionDesign(sec.id)}
                />
            ))}
        </div>
    );
}
