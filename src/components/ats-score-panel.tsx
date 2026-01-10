"use client";

import { useMemo } from 'react';
import type { AnalyzeResumeOutput } from '@/ai/flows/analyzeResumeFlow';
import { calculateATSScore, type ATSWarning } from '@/lib/ats';
import { AlertTriangle, CheckCircle, Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';


function ATSCircularProgress({ score }: { score: number }) {
    const circumference = 2 * Math.PI * 45; // 2 * pi * radius
    const offset = circumference - (score / 100) * circumference;

    const getColor = () => {
        if (score > 85) return "stroke-green-500";
        if (score > 60) return "stroke-yellow-500";
        return "stroke-red-500";
    }

    return (
        <div className="relative flex items-center justify-center w-32 h-32">
            <svg className="absolute" width="128" height="128" viewBox="0 0 100 100">
                <circle
                    className="stroke-gray-200"
                    strokeWidth="10"
                    cx="50"
                    cy="50"
                    r="45"
                    fill="transparent"
                />
                <circle
                    className={cn("transition-all duration-1000 ease-in-out", getColor())}
                    strokeWidth="10"
                    strokeLinecap="round"
                    cx="50"
                    cy="50"
                    r="45"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    transform="rotate(-90 50 50)"
                />
            </svg>
            <span className="text-3xl font-bold text-gray-700">{score}</span>
        </div>
    );
}

function WarningItem({ warning }: { warning: ATSWarning }) {
    const iconMap = {
        'critical': <AlertTriangle className="h-5 w-5 text-red-500" />,
        'suggestion': <Lightbulb className="h-5 w-5 text-yellow-500" />,
        'positive': <CheckCircle className="h-5 w-5 text-green-500" />,
    };

    const textClassMap = {
        'critical': 'text-red-700',
        'suggestion': 'text-yellow-700',
        'positive': 'text-green-700',
    }
    
    return (
         <li className="flex items-start gap-3">
            <div className="mt-1">{iconMap[warning.severity]}</div>
            <span className={cn("flex-1", textClassMap[warning.severity])}>{warning.message}</span>
        </li>
    )
}


export function ATSScorePanel({ resume }: { resume: AnalyzeResumeOutput }) {
    const { score, warnings } = useMemo(() => calculateATSScore(resume), [resume]);

    return (
        <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex flex-col items-center">
                <ATSCircularProgress score={score} />
                <p className="mt-2 text-lg font-semibold text-gray-600">Overall Score</p>
            </div>
            <div className="flex-1 w-full">
                <ul className="space-y-3">
                    {warnings.map((w, i) => (
                        <WarningItem key={i} warning={w} />
                    ))}
                </ul>
            </div>
        </div>
    );
}