/**
 * Demo data for /learn. No backend: progress, hearts, XP and attempts live in this browser's
 * localStorage, keyed by the signed-in demo user's email.
 */
import { Atom, BookOpen, Calculator, FlaskConical, Globe, Sprout, type LucideIcon } from 'lucide-react';
import { currentUser } from './demo-auth';
import { TOPICS } from './topics/data';
import type { SubjectSlug, Topic } from './topics/types';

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

export const topicsFor = (slug: string): Topic[] =>
    TOPICS.filter((t) => t.subject === slug).sort((a, b) => a.order - b.order);

export const findTopic = (id: string) => TOPICS.find((t) => t.id === id);

// ---------- per-user state ----------

export interface Attempt {
    id: string;
    subject: string;
    topicId?: string;
    title: string;
    mode: 'topic' | 'past-paper' | 'practice';
    score: number;
    totalQuestions: number;
    completedAt: string;
}

export interface LearnState {
    hearts: number;
    xp: number;
    streak: number;
    lastPlayed: string | null; // yyyy-mm-dd
    examSystem: ExamSystem;
    username: string;
    attempts: Attempt[];
    completed: Record<string, number>; // topicId -> best score %
}

const MAX_HEARTS = 5;
const key = () => `qx-learn:${currentUser()?.email ?? 'guest'}`;

function seed(): LearnState {
    const now = Date.now();
    const ago = (h: number) => new Date(now - h * 3600_000).toISOString();
    return {
        hearts: MAX_HEARTS,
        xp: 240,
        streak: 3,
        lastPlayed: null,
        examSystem: 'gabece',
        username: '',
        completed: { 'english-parts-of-speech': 80, [topicsFor('maths')[0]?.id ?? 'x']: 70 },
        attempts: [
            { id: 'a1', subject: 'english', title: 'Parts of Speech', mode: 'topic', score: 8, totalQuestions: 10, completedAt: ago(3) },
            { id: 'a2', subject: 'maths', title: topicsFor('maths')[0]?.title ?? 'Maths', mode: 'topic', score: 7, totalQuestions: 10, completedAt: ago(26) },
            { id: 'a3', subject: 'science', title: 'Past paper 2016', mode: 'past-paper', score: 4, totalQuestions: 10, completedAt: ago(50) },
            { id: 'a4', subject: 'english', title: 'Past paper 2018', mode: 'past-paper', score: 31, totalQuestions: 50, completedAt: ago(75) },
            { id: 'a5', subject: 'maths', title: 'Past paper 2015', mode: 'past-paper', score: 22, totalQuestions: 40, completedAt: ago(100) },
        ],
    };
}

export function loadState(): LearnState {
    try {
        const raw = localStorage.getItem(key());
        if (raw) return { ...seed(), ...(JSON.parse(raw) as Partial<LearnState>) };
    } catch {
        /* fall through */
    }
    const s = seed();
    saveState(s);
    return s;
}

export function saveState(s: LearnState) {
    localStorage.setItem(key(), JSON.stringify(s));
}

export function subjectProgress(s: LearnState, slug: string): number {
    const list = topicsFor(slug);
    if (!list.length) return 0;
    const done = list.filter((t) => (s.completed[t.id] ?? 0) >= 60).length;
    return Math.round((done / list.length) * 100);
}

/** Records a finished quiz: XP, streak, a heart on failure, topic completion. */
export function recordAttempt(a: Omit<Attempt, 'id' | 'completedAt'>): LearnState {
    const s = loadState();
    const pct = pctOf(a.score, a.totalQuestions);
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
    s.xp += a.score * 10;
    if (s.lastPlayed !== today) s.streak = s.lastPlayed === yesterday ? s.streak + 1 : 1;
    s.lastPlayed = today;
    if (pct < 60 && a.mode !== 'practice') s.hearts = Math.max(0, s.hearts - 1);
    if (a.topicId) s.completed[a.topicId] = Math.max(s.completed[a.topicId] ?? 0, pct);
    s.attempts = [{ ...a, id: crypto.randomUUID(), completedAt: new Date().toISOString() }, ...s.attempts].slice(0, 30);
    saveState(s);
    return s;
}

export function refillHearts() {
    const s = loadState();
    s.hearts = MAX_HEARTS;
    saveState(s);
    return s;
}

export const pctOf = (score: number, total: number) => (total > 0 ? Math.round((score / total) * 100) : 0);

export function relativeTime(iso: string): string {
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const h = Math.floor(mins / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    if (d === 1) return 'Yesterday';
    if (d < 7) return `${d}d ago`;
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function greeting(): string {
    const hour = Number(
        new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Banjul' }).format(new Date()),
    );
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

// ---------- league ----------

const NAMES = ['awa_j', 'lamin.c', 'fatou_bah', 'ousman', 'isatou_n', 'modou_t', 'mariama', 'ebrima_c', 'binta_s', 'alieu_j', 'kaddy', 'saikou'];

export interface LeagueEntry { userId: string; username: string; totalXp: number; rank: number }

export function leaderboard(s: LearnState) {
    const me = currentUser();
    const rows = NAMES.map((n, i) => ({ userId: n, username: n, totalXp: 1480 - i * 115 }));
    rows.push({ userId: 'me', username: s.username || (me?.name ?? 'you').split(' ')[0].toLowerCase(), totalXp: s.xp });
    const ranked: LeagueEntry[] = rows.sort((a, b) => b.totalXp - a.totalXp).map((r, i) => ({ ...r, rank: i + 1 }));
    return { top: ranked.slice(0, 10), myRank: ranked.find((r) => r.userId === 'me')!.rank };
}

export function avatarColor(seed: string): string {
    const palette = ['#ff9600', '#1cb0f6', '#ce82ff', '#58cc02', '#ff4b4b', '#ffc800', '#ff6d43'];
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    return palette[hash % palette.length];
}

export const initialOf = (name: string) => (name?.trim()?.[0] || '?').toUpperCase();

export const DEMO_FLASHCARDS = [
    { id: 'f1', subject: 'science', term: 'Photosynthesis', explanation: 'Green plants use light energy, carbon dioxide and water to make glucose and oxygen in their chloroplasts.', topic: 'Plant nutrition', createdAt: new Date(Date.now() - 2 * 86400_000).toISOString() },
    { id: 'f2', subject: 'maths', term: 'Pythagoras’ theorem', explanation: 'In a right-angled triangle, a² + b² = c², where c is the hypotenuse.', topic: 'Geometry', createdAt: new Date(Date.now() - 4 * 86400_000).toISOString() },
    { id: 'f3', subject: 'english', term: 'Adverb', explanation: 'A word that describes a verb, adjective or another adverb — e.g. quickly, very, often.', topic: 'Parts of speech', createdAt: new Date(Date.now() - 6 * 86400_000).toISOString() },
];

// ---------- questions ----------

export interface Question {
    q: string;
    options: string[];
    answer: number;
    explanation: string;
}

const BANK: Record<string, Question[]> = {
    maths: [
        { q: 'Simplify 3x + 5x − 2x.', options: ['6x', '10x', '8x', '4x'], answer: 0, explanation: '3 + 5 − 2 = 6, so 6x.' },
        { q: 'What is 15% of 200?', options: ['15', '20', '30', '35'], answer: 2, explanation: '0.15 × 200 = 30.' },
        { q: 'Solve 2x + 4 = 14.', options: ['x = 4', 'x = 5', 'x = 6', 'x = 9'], answer: 1, explanation: '2x = 10, so x = 5.' },
        { q: 'The sum of angles in a triangle is…', options: ['90°', '180°', '270°', '360°'], answer: 1, explanation: 'Interior angles of a triangle add up to 180°.' },
        { q: 'Express 0.75 as a fraction.', options: ['3/5', '7/10', '3/4', '4/5'], answer: 2, explanation: '0.75 = 75/100 = 3/4.' },
        { q: 'Area of a rectangle 8 cm by 5 cm?', options: ['13 cm²', '26 cm²', '40 cm²', '45 cm²'], answer: 2, explanation: '8 × 5 = 40 cm².' },
        { q: 'What is √81?', options: ['8', '9', '7', '81'], answer: 1, explanation: '9 × 9 = 81.' },
        { q: 'Next number: 2, 4, 8, 16, …', options: ['18', '24', '32', '20'], answer: 2, explanation: 'Each term doubles: 16 × 2 = 32.' },
    ],
    english: [
        { q: 'Choose the noun: "The girl ran quickly."', options: ['ran', 'girl', 'quickly', 'the'], answer: 1, explanation: '"Girl" names a person.' },
        { q: 'Plural of "child" is…', options: ['childs', 'childes', 'children', 'childrens'], answer: 2, explanation: '"Children" is the irregular plural.' },
        { q: 'Opposite of "generous":', options: ['kind', 'mean', 'rich', 'brave'], answer: 1, explanation: 'Mean (stingy) is the antonym of generous.' },
        { q: 'She ___ to school every day.', options: ['go', 'goes', 'going', 'gone'], answer: 1, explanation: 'Third person singular present takes "goes".' },
        { q: 'Which is an adverb?', options: ['happy', 'happily', 'happiness', 'happier'], answer: 1, explanation: '"Happily" describes how something is done.' },
        { q: 'Past tense of "write":', options: ['writed', 'wrote', 'written', 'writes'], answer: 1, explanation: '"Wrote" is the simple past.' },
        { q: 'Synonym of "rapid":', options: ['slow', 'fast', 'late', 'weak'], answer: 1, explanation: 'Rapid means fast.' },
        { q: 'Pick the correct spelling:', options: ['recieve', 'receive', 'receeve', 'riceive'], answer: 1, explanation: '"i before e except after c".' },
    ],
    science: [
        { q: 'The basic unit of life is the…', options: ['atom', 'cell', 'organ', 'tissue'], answer: 1, explanation: 'All living things are made of cells.' },
        { q: 'Water boils at (sea level)…', options: ['50 °C', '90 °C', '100 °C', '120 °C'], answer: 2, explanation: 'Pure water boils at 100 °C at sea level.' },
        { q: 'Plants make food by…', options: ['respiration', 'photosynthesis', 'digestion', 'transpiration'], answer: 1, explanation: 'Photosynthesis uses light to make glucose.' },
        { q: 'Which gas do we breathe out most?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], answer: 1, explanation: 'Exhaled air is still mostly nitrogen (~78%).' },
        { q: 'The SI unit of force is the…', options: ['joule', 'watt', 'newton', 'pascal'], answer: 2, explanation: 'Force is measured in newtons.' },
        { q: 'Which organ pumps blood?', options: ['lungs', 'liver', 'heart', 'kidney'], answer: 2, explanation: 'The heart pumps blood around the body.' },
        { q: 'H₂O is the formula for…', options: ['salt', 'water', 'oxygen', 'sugar'], answer: 1, explanation: 'Two hydrogen atoms and one oxygen atom.' },
        { q: 'A magnet attracts…', options: ['wood', 'iron', 'plastic', 'glass'], answer: 1, explanation: 'Iron is magnetic.' },
    ],
    ses: [
        { q: 'The capital of The Gambia is…', options: ['Serekunda', 'Banjul', 'Brikama', 'Basse'], answer: 1, explanation: 'Banjul is the capital city.' },
        { q: 'The Gambia gained independence in…', options: ['1957', '1960', '1965', '1970'], answer: 2, explanation: '18 February 1965.' },
        { q: 'The longest river in The Gambia is the…', options: ['Niger', 'Gambia River', 'Senegal', 'Volta'], answer: 1, explanation: 'The River Gambia runs through the country.' },
        { q: 'ECOWAS stands for Economic Community of…', options: ['West African States', 'Eastern African States', 'World African States', 'West Asian States'], answer: 0, explanation: 'Economic Community of West African States.' },
        { q: 'Which country surrounds The Gambia?', options: ['Mali', 'Guinea', 'Senegal', 'Ghana'], answer: 2, explanation: 'Senegal surrounds The Gambia on three sides.' },
        { q: 'The Gambian currency is the…', options: ['Cedi', 'Naira', 'Dalasi', 'CFA franc'], answer: 2, explanation: 'The dalasi (GMD).' },
    ],
    agriculture: [
        { q: 'Groundnut is mainly grown for…', options: ['fibre', 'oil and food', 'timber', 'rubber'], answer: 1, explanation: 'Groundnuts give oil and food.' },
        { q: 'Which is a cereal crop?', options: ['cassava', 'millet', 'okra', 'mango'], answer: 1, explanation: 'Millet is a cereal (grass family).' },
        { q: 'Adding organic matter to soil improves…', options: ['erosion', 'soil fertility', 'salinity', 'acidity only'], answer: 1, explanation: 'Organic matter adds nutrients and structure.' },
        { q: 'Crop rotation helps to…', options: ['increase pests', 'reduce soil fertility', 'control pests and diseases', 'waste land'], answer: 2, explanation: 'Rotating crops breaks pest cycles.' },
        { q: 'A young cow is called a…', options: ['kid', 'calf', 'lamb', 'foal'], answer: 1, explanation: 'Young cattle are calves.' },
        { q: 'Which tool is used for tilling?', options: ['hoe', 'sickle', 'secateurs', 'knapsack sprayer'], answer: 0, explanation: 'The hoe loosens soil.' },
    ],
};

export function questionsFor(subject: string, count = 8): Question[] {
    const bank = BANK[subject] ?? BANK.science;
    return [...bank].sort(() => Math.random() - 0.5).slice(0, Math.min(count, bank.length));
}
