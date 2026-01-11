"use client";

import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";
import type { AnalyzeDesignOutput } from "@/ai/flows/analyzeDesignFlow";
import { cn } from '@/lib/utils';
import React, { useLayoutEffect, useRef, useState } from "react";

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

const textAlignMap: any = {
    "left": "text-left",
    "center": "text-center",
    "right": "text-right",
}

const textTransformMap: any = {
    "uppercase": "uppercase",
    "lowercase": "lowercase",
    "capitalize": "capitalize",
    "none": "normal-case",
}

const getFontFamily = (fontName: string) => {
    switch (fontName?.toLowerCase()) {
        case 'lora': return 'font-serif';
        case 'inter': return 'font-sans';
        default: return 'font-sans';
    }
}

// A single section renderer to be measured
const Section = ({ id, design, content, onRefUpdate }: { id: string, design: AnalyzeDesignOutput, content: any, onRefUpdate: (el: HTMLDivElement | null) => void}) => {
    if (!content || !design.sections[id]) return null;

    const sectionDesign = design.sections[id];
    
    const sectionTitleStyle = {
        ...design.typography.scale.sectionTitle,
        letterSpacing: design.typography.scale.sectionTitle.letterSpacing ? `${design.typography.scale.sectionTitle.letterSpacing}pt` : undefined,
    }
    
    const sectionBodyStyle = {
        ...design.typography.scale.body
    }

    const dividerStyle = {
        borderBottomWidth: design.decorations.sectionDivider.type === 'line' ? `${design.decorations.sectionDivider.thickness}pt` : '0',
        opacity: design.decorations.sectionDivider.opacity,
        marginTop: `${design.decorations.sectionDivider.spacing.before}pt`,
        marginBottom: `${design.decorations.sectionDivider.spacing.after}pt`,
    };

    return (
        <div 
            ref={onRefUpdate}
            style={{ 
                breakInside: sectionDesign.column === 'full' ? 'avoid' : 'auto', // simplified logic
                marginBottom: `${sectionDesign.spacingAfter}pt`,
            }}
            className={cn(sectionDesign.column === 'full' ? 'col-span-full' : '')}
        >
             <h2
                className={cn(
                    fontWeightMap[design.typography.scale.sectionTitle.weight],
                    textTransformMap[design.typography.scale.sectionTitle.transform]
                )}
                style={sectionTitleStyle}
             >
                {id.toUpperCase()}
            </h2>
            <div style={dividerStyle} />
            <div style={sectionBodyStyle}>
                {id === 'summary' && <p>{content}</p>}
                {id === 'skills' && <p>{Array.isArray(content) ? content.join(', ') : content}</p>}
                {id === 'experience' && content.map((exp: any, index: number) => (
                    <div key={index} style={{ marginBottom: '12pt', breakInside: 'avoid' }}>
                        <div className="flex justify-between items-baseline">
                            <p className={fontWeightMap[600]}>{exp.jobTitle}</p>
                            <p style={{fontSize: design.typography.scale.meta.size}}>{exp.startDate} - {exp.endDate}</p>
                        </div>
                         <div className="flex justify-between items-baseline">
                            <p className={fontWeightMap[500]}>{exp.company}</p>
                            <p style={{fontSize: design.typography.scale.meta.size}}>{exp.location}</p>
                        </div>
                        <ul style={{ paddingLeft: `${design.lists.indent}pt`, listStyleType: design.lists.style, marginTop: '4pt', listStylePosition: 'outside' }}>
                            {exp.responsibilities.map((r: string, i: number) => <li key={i} style={{paddingLeft: `${design.lists.spacing}pt`, marginBottom: '2pt'}}>{r}</li>)}
                        </ul>
                    </div>
                ))}
                {id === 'education' && content.map((edu: any, index: number) => (
                     <div key={index} style={{ marginBottom: '8pt', breakInside: 'avoid'}}>
                        <div className="flex justify-between items-baseline">
                            <p className={fontWeightMap[600]}>{edu.degree}</p>
                            <p style={{fontSize: design.typography.scale.meta.size}}>{edu.graduationDate}</p>
                        </div>
                        <p>{edu.school}, {edu.location}</p>
                     </div>
                ))}
            </div>
        </div>
    )
}


const Header = ({ design, content }: { design: AnalyzeDesignOutput, content: AnalyzeResumeOutput }) => {
    const headerDesign = design.sections?.header ?? { spacingAfter: 18, alignment: "center" };
    const name = content.experience?.[0]?.company ? `${content.experience[0].company.split(' ')[0]} Resume` : "Your Name";
    const contactInfo = { email: "your.email@example.com", phone: "123-456-7890", location: "City, State" };

    const headerStyle = {
        ...design.typography.scale.name,
        letterSpacing: design.typography.scale.name.letterSpacing ? `${design.typography.scale.name.letterSpacing}pt` : undefined,
    }

    return (
        <div 
            style={{ marginBottom: `${headerDesign.spacingAfter}pt`, breakInside: 'avoid-page' }} 
            className={textAlignMap[headerDesign.alignment] || 'text-center'} 
        >
            <h1 
                className={cn(
                    fontWeightMap[headerStyle.weight],
                    textTransformMap[headerStyle.transform]
                )}
                style={{ fontSize: `${headerStyle.size}pt`, lineHeight: headerStyle.lineHeight, letterSpacing: headerStyle.letterSpacing }}
            >
                {name}
            </h1>
            <div className="flex justify-center gap-x-3" style={{fontSize: `${design.typography.scale.meta.size}pt`, lineHeight: design.typography.scale.meta.lineHeight}}>
                <span>{contactInfo.location}</span>
                <span>&middot;</span>
                <span>{contactInfo.email}</span>
                <span>&middot;</span>
                <span>{contactInfo.phone}</span>
            </div>
        </div>
    );
};


export function ResumeRenderer({ content, design }: ResumeRendererProps) {
    if (!content || !design || !design.sections || typeof design.sections !== 'object') {
        return <div className="bg-white shadow-lg p-8" style={{ width: '8.5in', height: '11in' }}>Loading or invalid design...</div>;
    }

    const pageStyle = {
        paddingTop: `${design.page.margin.top || 40}pt`,
        paddingBottom: `${design.page.margin.bottom || 40}pt`,
        paddingLeft: `${design.page.margin.left || 36}pt`,
        paddingRight: `${design.page.margin.right || 36}pt`,
        fontFamily: design.typography.fontFamily.primary,
        fontSize: `${design.typography.scale.body.size}pt`,
        lineHeight: design.typography.scale.body.lineHeight,
    };
    
    const gridStyle: React.CSSProperties = {
        display: 'grid',
        gridTemplateColumns: design.grid.type === 'two-column' 
            ? `${(design.grid.columns.find(c => c.id === 'left')?.width || 0.3) * 100}% ${(design.grid.columns.find(c => c.id === 'right')?.width || 0.7) * 100}%`
            : '1fr',
        gap: `${design.grid.gap}pt`,
    };

    const sectionOrder = ['summary', 'skills', 'experience', 'education', 'projects'];
    
    const renderableSections = sectionOrder.filter(id => design.sections[id] && content[id as keyof AnalyzeResumeOutput]);
    const leftColSections = renderableSections.filter(id => design.sections[id].column === 'left');
    const rightColSections = renderableSections.filter(id => design.sections[id].column === 'right');
    const fullColSections = renderableSections.filter(id => design.sections[id].column === 'full');


    return (
        <div 
            className={cn("bg-white shadow-lg text-gray-800", getFontFamily(design.typography.fontFamily.primary))}
            style={{ width: '8.5in', minHeight: '11in', ...pageStyle }}
        >
           <Header design={design} content={content} />
            
            <div style={gridStyle}>
                {/* Full-width sections first */}
                <div>
                     {fullColSections.map(id => (
                        <Section key={id} id={id} design={design} content={content[id as keyof AnalyzeResumeOutput]} onRefUpdate={()=>{}}/>
                    ))}
                </div>

                {/* Two-column layout */}
                {design.grid.type === 'two-column' ? (
                   <>
                    <div> {/* Left Column */}
                        {leftColSections.map(id => (
                            <Section key={id} id={id} design={design} content={content[id as keyof AnalyzeResumeOutput]} onRefUpdate={()=>{}}/>
                        ))}
                    </div>
                    <div> {/* Right Column */}
                        {rightColSections.map(id => (
                            <Section key={id} id={id} design={design} content={content[id as keyof AnalyzeResumeOutput]} onRefUpdate={()=>{}}/>
                        ))}
                    </div>
                   </>
                ) : (
                    <div> {/* Single column layout for remaining */}
                         {leftColSections.concat(rightColSections).map(id => (
                             <Section key={id} id={id} design={design} content={content[id as keyof AnalyzeResumeOutput]} onRefUpdate={()=>{}}/>
                         ))}
                    </div>
                )}
            </div>
        </div>
    );
}