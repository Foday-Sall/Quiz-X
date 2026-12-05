import { Atom, BookOpen, Calculator, FlaskConical, Globe, type LucideIcon, Sprout } from 'lucide-react';
import { TOPICS } from '@/data/topics';
import { SubjectSlug, Topic } from '@/types/topic';

export type ExamSystem = 'gabece' | 'wassce';

export const EXAM_LABELS: Record<ExamSystem, string> = { gabece: 'GABECE', wassce: 'WASSCE' };

export interface SubjectInfo {
    name: string;
    slug: SubjectSlug;
    color: string;
    text: string;
    icon: LucideIcon;
}

export const SUBJECTS: SubjectInfo[] = [
    { name: 'Maths', slug: 'maths', color: '#4d61ff', text: '#ffffff', icon: Calculator },
    { name: 'English', slug: 'english', color: '#ff3e00', text: '#ffffff', icon: BookOpen },
    { name: 'Science', slug: 'science', color: '#00e0b0', text: '#050505', icon: FlaskConical },
    { name: 'SES', slug: 'ses', color: '#ffc800', text: '#050505', icon: Globe },
    { name: 'Agriculture', slug: 'agriculture', color: '#6bcf3d', text: '#ffffff', icon: Sprout },
];

export const PAPER_SUBJECTS: Record<ExamSystem, { label: string; slug: string; range: string; caption: string }[]> = {
    gabece: [
        { label: 'English', slug: 'english', range: '1999–2018', caption: 'Gambia' },
        { label: 'Maths', slug: 'maths', range: '1999–2018', caption: 'Gambia' },
        { label: 'SES', slug: 'ses', range: '1999–2018', caption: 'Gambia' },
        { label: 'Science', slug: 'science', range: '1999–2018', caption: 'Gambia' },
        { label: 'Agriculture', slug: 'agriculture', range: '1999–2026', caption: 'Objective papers' },
    ],
    wassce: [
        { label: 'English Language', slug: 'english', range: '2000–2025', caption: 'WASSCE · Core' },
        { label: 'Mathematics', slug: 'maths', range: '2000–2025', caption: 'WASSCE · Core' },
        { label: 'Physics', slug: 'physics', range: '2000–2025', caption: 'WASSCE · Core' },
        { label: 'Biology', slug: 'biology', range: '2000–2024', caption: 'WASSCE · Core' },
        { label: 'Chemistry', slug: 'chemistry', range: '2000–2025', caption: 'WASSCE · Core' },
        { label: 'Geography', slug: 'geography', range: '2000–2025', caption: 'WASSCE · Elective' },
        { label: 'Agriculture', slug: 'agriculture', range: '2000–2025', caption: 'WASSCE · Elective' },
    ],
};

export const subjectInfo = (slug: string): SubjectInfo =>
    SUBJECTS.find((s) => s.slug === slug) ?? { name: slug, slug: slug as SubjectSlug, color: '#2563eb', text: '#fff', icon: Atom };

export const topicsFor = (slug: string): Topic[] => TOPICS.filter((t) => t.subject === slug).sort((a, b) => a.order - b.order);

export const findTopic = (id: string) => TOPICS.find((t) => t.id === id);
