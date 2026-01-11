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

const textAlignMap = {
    "left": "text-left",
    "center": "text-center",
    "right": "text-right",
}

const textTransformMap = {
    "uppercase": "uppercase",
    "lowercase": "lowercase",
    "capitalize": "capitalize",
    "none": "normal-case",
}

const getFontFamily = (fontName: string) => {
    switch (fontName) {
        case 'Lora': return 'font-serif';
        case 'Inter': return 'font-sans';
        default: return 'font-sans';
    }
}

export function ResumeRenderer({ content, design }: ResumeRendererProps) {
    
    // In a real app, you would have a more robust way to get contact info
    const contactInfo = {
        email: "your.email@email.com",
        phone: "(555) 123-4567",
        location: "Your City, State"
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
    
    const columnsStyle = {
        display: 'grid',
        gridTemplateColumns: design.grid.columns.map(c => `${c.width! * 100}%`).join(' '),
        gap: `${design.grid.gap}pt`,
    };

    const headerStyle = {
        ...design.typography.scale.name,
        letterSpacing: design.typography.scale.name.letterSpacing ? `${design.typography.scale.name.letterSpacing}pt` : undefined,
    }
    
    const sectionTitleStyle = (id: string) => {
      const sectionDesign = design.sections[id];
      if (!sectionDesign) return {};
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
        const headerDesign = design.sections.header;
        return (
            <div 
                style={{ marginBottom: `${headerDesign.spacingAfter}pt` }} 
                className={textAlignMap[design.typography.scale.name.transform as keyof typeof textAlignMap] ?? 'text-center'}
            >
                <h1 
                    className={cn(
                        fontWeightMap[headerStyle.weight],
                        textTransformMap[headerStyle.transform as keyof typeof textTransformMap]
                    )}
                    style={{ fontSize: `${headerStyle.size}pt`, lineHeight: headerStyle.lineHeight, letterSpacing: headerStyle.letterSpacing }}
                >
                    {"Your Name"} {/* Placeholder */}
                </h1>
                {/* Contact info will be added here from content once schema supports it */}
                <div className="flex justify-center gap-x-3 text-sm" style={{fontSize: `${design.typography.scale.meta.size}pt`, lineHeight: design.typography.scale.meta.lineHeight}}>
                    <span>{contactInfo.location}</span>
                    <span>&middot;</span>
                    <span>{contactInfo.email}</span>
                    <span>&middot;</span>
                    <span>{contactInfo.phone}</span>
                </div>
            </div>
        )
    };
    
    const renderSection = (id: string, contentItem: any) => {
        const sectionDesign = design.sections[id];
        if (!sectionDesign || !contentItem) return null;

        const TitleComponent = () => (
             <h2
                className={cn(
                    fontWeightMap[design.typography.scale.sectionTitle.weight],
                    textTransformMap[design.typography.scale.sectionTitle.transform as keyof typeof textTransformMap]
                )}
                style={sectionTitleStyle(id)}
             >
                {id}
            </h2>
        );
        
        const DividerComponent = () => (
             <div style={dividerStyle} />
        );

        return (
            <div style={{ marginBottom: `${sectionDesign.spacingAfter}pt`}}>
                <TitleComponent />
                <DividerComponent />
                <div style={sectionBodyStyle}>
                    {id === 'summary' && <p>{contentItem}</p>}
                    {id === 'skills' && <p>{contentItem.join(', ')}</p>}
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
                            <ul style={{ paddingLeft: `${design.lists.indent}pt`, listStyleType: design.lists.style, marginTop: '4pt', spaceY: `${design.lists.spacing}pt` }}>
                                {exp.responsibilities.map((r: string, i: number) => <li key={i}>{r}</li>)}
                            </ul>
                        </div>
                    ))}
                    {id === 'education' && contentItem.map((edu: any, index: number) => (
                         <div key={index} style={{ marginBottom: '8pt'}}>
                            <div className="flex justify-between items-baseline">
                                <p className={fontWeightMap[600]}>{edu.degree}</p>
                                <p style={{fontSize: design.typography.scale.meta.size}}>{edu.graduationDate}</p>
                            </div>
                            <p>{edu.school}</p>
                         </div>
                    ))}
                </div>
            </div>
        )
    }

    const sectionOrder = Object.keys(design.sections);
    const columns: { [key: string]: string[] } = { '0': [], '1': [] };
    
    // Simplified column logic, assuming "left" is col 0, "right" is col 1
    sectionOrder.forEach(id => {
      const sectionDesign = design.sections[id];
      if (!sectionDesign) return;
      
      if (id === 'header') return; // Header is special cased

      const colIndex = sectionDesign.column === 'left' ? 0 : 1;
      columns[colIndex].push(id);
    });
    
    if (design.grid.type === 'single-column') {
        columns['0'] = sectionOrder.filter(id => id !== 'header');
        columns['1'] = [];
    }


    return (
        <div 
            className={cn("bg-white shadow-lg text-gray-800", getFontFamily(design.typography.fontFamily.primary))}
            style={{ width: '8.5in', minHeight: '11in', ...pageStyle }}
        >
            {renderHeader()}

            <div style={columnsStyle}>
                <div> {/* Column 1 */}
                    {columns[0].map(id => renderSection(id, (content as any)[id]))}
                </div>
                <div> {/* Column 2 */}
                    {columns[1].map(id => renderSection(id, (content as any)[id]))}
                </div>
            </div>
        </div>
    );
}
