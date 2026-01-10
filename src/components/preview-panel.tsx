"use client";

import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";

interface PreviewPanelProps {
    resume: AnalyzeResumeOutput;
}


function SectionPreview({ section }: { section: { title: string; items: any[], type: string } }) {
    if (!section.items || section.items.length === 0) return null;

    return (
        <div className="mb-6">
            <h2 className="text-xl font-bold border-b-2 border-gray-300 pb-1 mb-2 uppercase tracking-widest">{section.title}</h2>
            {section.type === 'experience' && section.items.map((item: any, index: number) => (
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
                            <li key={rIndex} className="text-sm text-gray-700">{resp}</li>
                        ))}
                    </ul>
                </div>
            ))}
             {section.type === 'education' && section.items.map((item: any, index: number) => (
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
            {section.type === 'skills' && (
                 <p className="text-sm text-gray-700">{section.items.join(' · ')}</p>
            )}
        </div>
    )
}

function ResumePreview({ resume }: PreviewPanelProps) {
    // This is a placeholder for a real resume data structure.
    // We'll use the analysisResult for now.

    const getHeaderFromExperience = () => {
        if (resume.experience && resume.experience.length > 0) {
            return {
                name: "Your Name", // Placeholder
                title: resume.experience[0].jobTitle,
                location: resume.experience[0].location
            }
        }
        return { name: "Your Name", title: "Professional", location: "Your Location" };
    }

    const header = getHeaderFromExperience();

    const sections = [
        { id: 'experience', type: 'experience', title: 'Experience', items: resume.experience },
        { id: 'education', type: 'education', title: 'Education', items: resume.education },
        { id: 'skills', type: 'skills', title: 'Skills', items: resume.skills },
    ];


    return (
        <div className="bg-white p-12 shadow-lg max-w-[8.5in] min-h-[11in] mx-auto font-serif text-gray-800">
            <div className="text-center mb-8">
                <h1 className="text-4xl font-bold tracking-wider">{header.name}</h1>
                <p className="text-lg font-medium text-gray-600">{header.title}</p>
                <div className="flex justify-center gap-4 text-sm mt-2">
                    <span>{header.location}</span>
                    <span>·</span>
                    <span>your.email@email.com</span>
                    <span>·</span>
                    <span>(555) 123-4567</span>
                </div>
            </div>

            {resume.summary && (
                <div className="mb-6">
                    <h2 className="text-xl font-bold border-b-2 border-gray-300 pb-1 mb-2 uppercase tracking-widest">Summary</h2>
                    <p className="text-sm text-gray-700">{resume.summary}</p>
                </div>
            )}

            {sections.map(sec => (
                <SectionPreview key={sec.id} section={sec} />
            ))}
        </div>
    );
}


export function PreviewPanel({ resume }: PreviewPanelProps) {
    return (
        <div className="bg-gray-100 p-6 overflow-y-auto">
            <ResumePreview resume={resume} />
        </div>
    );
}
