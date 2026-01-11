"use client";

import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";
import type { AnalyzeDesignOutput } from "@/ai/flows/analyzeDesignFlow";
import { cn } from '@/lib/utils';
import React from "react";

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
    // This is a simplification. In a real app, you'd load fonts from Google Fonts etc.
    switch (fontName?.toLowerCase()) {
        case 'lora': return 'font-serif';
        case 'inter': return 'font-sans';
        default: return 'font-sans';
    }
}

const getColumnSpan = (column: 'full' | 'left' | 'right' | 'main', gridType: string) => {
    if (gridType === 'single-column' || column === 'full') {
        return 'col-span-full';
    }
    if (column === 'left') return 'col-start-1';
    if (column === 'right') return 'col-start-2';
    if (column === 'main') return 'col-start-1';
    return 'col-span-full';
}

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
            ? `${(design.grid.columns[0]?.width || 0.5) * 100}% ${(design.grid.columns[1]?.width || 0.5) * 100}%`
            : '1fr',
        gap: `${design.grid.gap}pt`,
    };

    const headerStyle = {
        ...design.typography.scale.name,
        letterSpacing: design.typography.scale.name.letterSpacing ? `${design.typography.scale.name.letterSpacing}pt` : undefined,
    }
    
    const sectionTitleStyle = (id: string) => {
      return {
          ...design.typography.scale.sectionTitle,
          letterSpacing: design.typography.scale.sectionTitle.letterSpacing ? `${design.typography.scale.sectionTitle.letterSpacing}pt` : undefined,
      }
    };
    
    const sectionBodyStyle = {
        ...design.typography.scale.body
    }

    const dividerStyle = {
        borderBottomWidth: design.decorations.sectionDivider.type === 'line' ? `${design.decorations.sectionDivider.thickness}pt` : '0',
        opacity: design.decorations.sectionDivider.opacity,
        marginTop: `${design.decorations.sectionDivider.spacing.before}pt`,
        marginBottom: `${design.decorations.sectionDivider.spacing.after}pt`,
    };

    const renderHeader = () => {
        const headerDesign = design.sections?.header ?? { spacingAfter: 18, alignment: "center" };
        // A placeholder for name, ideally this comes from the content model
        const name = "Your Name"; 
        const contactInfo = { email: "your.email@example.com", phone: "123-456-7890", location: "City, State" };

        return (
            <div 
                style={{ marginBottom: `${headerDesign.spacingAfter}pt` }} 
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
        )
    };
    
    const renderSection = (id: string) => {
        const sectionDesign = design.sections[id];
        const contentItem = (content as any)[id];
        if (!sectionDesign || !contentItem) return null;

        const TitleComponent = () => (
             <h2
                className={cn(
                    fontWeightMap[design.typography.scale.sectionTitle.weight],
                    textTransformMap[design.typography.scale.sectionTitle.transform]
                )}
                style={sectionTitleStyle(id)}
             >
                {id.toUpperCase()}
            </h2>
        );
        
        const DividerComponent = () => (
             <div style={dividerStyle} />
        );

        return (
            <div style={{ marginBottom: `${sectionDesign.spacingAfter}pt`, breakInside: 'avoid' }}>
                <TitleComponent />
                <DividerComponent />
                <div style={sectionBodyStyle}>
                    {id === 'summary' && <p>{contentItem}</p>}
                    {id === 'skills' && <p>{Array.isArray(contentItem) ? contentItem.join(', ') : contentItem}</p>}
                    {id === 'experience' && contentItem.map((exp: any, index: number) => (
                        <div key={index} style={{ marginBottom: '12pt'}}>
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
                    {id === 'education' && contentItem.map((edu: any, index: number) => (
                         <div key={index} style={{ marginBottom: '8pt'}}>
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

    const sectionOrder = ['summary', 'experience', 'education', 'skills', 'projects'];
    const columns: { '0': string[], '1': string[] } = { '0': [], '1': [] };
    
    sectionOrder.forEach(id => {
      const sectionDesign = design.sections[id];
      if (!sectionDesign) return;
      
      const colId = sectionDesign.column === 'left' ? '0' : (sectionDesign.column === 'right' ? '1' : '0');
      columns[colId as '0' | '1'].push(id);
    });
    
    if (design.grid.type === 'single-column') {
        const singleColSections: string[] = [];
        sectionOrder.forEach(id => {
             if (design.sections[id]) singleColSections.push(id)
        });
        columns['0'] = singleColSections;
        columns['1'] = [];
    }


    return (
        <div 
            className={cn("bg-white shadow-lg text-gray-800", getFontFamily(design.typography.fontFamily.primary))}
            style={{ width: '8.5in', minHeight: '11in', ...pageStyle }}
        >
            {renderHeader()}

            <div style={gridStyle}>
                <div> {/* Column 1 (Left or Main) */}
                    {columns[0].map(id => renderSection(id))}
                </div>
                {design.grid.type === 'two-column' && (
                    <div> {/* Column 2 (Right) */}
                        {columns[1].map(id => renderSection(id))}
                    </div>
                )}
            </div>
        </div>
    );
}
