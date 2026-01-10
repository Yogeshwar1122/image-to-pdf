import type { AnalyzeResumeOutput } from "@/ai/flows/analyzeResumeFlow";

export type ATSWarning = {
    message: string;
    severity: 'critical' | 'suggestion' | 'positive';
};

const MIN_SUMMARY_LENGTH = 50;
const MAX_SUMMARY_LENGTH = 250;
const MIN_EXPERIENCE_RESPONSIBILITIES = 2;
const MIN_SKILLS_COUNT = 5;

export function calculateATSScore(resume: AnalyzeResumeOutput) {
    let score = 100;
    const warnings: ATSWarning[] = [];

    // Summary checks
    if (!resume.summary || resume.summary.trim().length === 0) {
        score -= 15;
        warnings.push({ message: "Missing professional summary. A summary helps recruiters quickly understand your profile.", severity: 'critical' });
    } else if (resume.summary.length < MIN_SUMMARY_LENGTH) {
        score -= 5;
        warnings.push({ message: `Your summary is very short. Consider expanding it to better showcase your key qualifications. (Aim for ${MIN_SUMMARY_LENGTH}+ characters)`, severity: 'suggestion' });
    } else if (resume.summary.length > MAX_SUMMARY_LENGTH) {
        score -= 5;
        warnings.push({ message: `Your summary is a bit long. Try to make it more concise. (Aim for under ${MAX_SUMMARY_LENGTH} characters)`, severity: 'suggestion' });
    } else {
        warnings.push({ message: "Professional summary is well-written.", severity: 'positive' });
    }

    // Skills check
    if (!resume.skills || resume.skills.length === 0) {
        score -= 20;
        warnings.push({ message: "No skills section found. This is a critical section for ATS keyword matching.", severity: 'critical' });
    } else if (resume.skills.length < MIN_SKILLS_COUNT) {
        score -= 10;
        warnings.push({ message: `You have listed very few skills. Add at least ${MIN_SKILLS_COUNT} relevant skills to improve your chances.`, severity: 'suggestion' });
    } else {
        warnings.push({ message: "Skills section is populated with keywords.", severity: 'positive' });
    }

    // Experience check
    if (!resume.experience || resume.experience.length === 0) {
        score -= 15;
        warnings.push({ message: "No work experience listed. If you have any, it's crucial to add it.", severity: 'critical' });
    } else {
        resume.experience.forEach(exp => {
            if (exp.responsibilities.length < MIN_EXPERIENCE_RESPONSIBILITIES) {
                score -= 5;
                warnings.push({ message: `Job entry '${exp.jobTitle}' at '${exp.company}' has very few responsibilities listed. Flesh this out with more detail.`, severity: 'suggestion' });
            }
        });
        warnings.push({ message: "Work experience is detailed.", severity: 'positive' });
    }
    
    // Final score adjustment
    score = Math.max(0, score);
    
    // Sort warnings by severity
    const severityOrder = { 'critical': 0, 'suggestion': 1, 'positive': 2 };
    warnings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    return { score, warnings };
}