export interface Question {
    q: string;
    options: string[];
    answer: number;
    explanation: string;
    /** Question number shown in the long-question view, e.g. "12". */
    questionNumber?: string;
    /** Full prompt when `q` is a short label. */
    promptText?: string;
    /** Official instructions, shown in the instructions reader. */
    instructionText?: string;
    /** Reading passage for cloze (gap-fill) questions. */
    passageText?: string;
    /** Gap number inside the passage, e.g. "77". */
    gapNumber?: string;
    questionKind?: string;
    /** Diagram shown with the question; switches to the long-question layout. */
    imageUrl?: string;
}

export const BANK: Record<string, Question[]> = {
    maths: [
        { q: 'Simplify 3x + 5x − 2x.', options: ['6x', '10x', '8x', '4x'], answer: 0, explanation: '3 + 5 − 2 = 6, so 6x.' },
        { q: 'What is 15% of 200?', options: ['15', '20', '30', '35'], answer: 2, explanation: '0.15 × 200 = 30.' },
        { q: 'Solve 2x + 4 = 14.', options: ['x = 4', 'x = 5', 'x = 6', 'x = 9'], answer: 1, explanation: '2x = 10, so x = 5.' },
        {
            q: 'The sum of angles in a triangle is…',
            options: ['90°', '180°', '270°', '360°'],
            answer: 1,
            explanation: 'Interior angles of a triangle add up to 180°.',
        },
        { q: 'Express 0.75 as a fraction.', options: ['3/5', '7/10', '3/4', '4/5'], answer: 2, explanation: '0.75 = 75/100 = 3/4.' },
        {
            q: 'Area of a rectangle 8 cm by 5 cm?',
            options: ['13 cm²', '26 cm²', '40 cm²', '45 cm²'],
            answer: 2,
            explanation: '8 × 5 = 40 cm².',
        },
        { q: 'What is √81?', options: ['8', '9', '7', '81'], answer: 1, explanation: '9 × 9 = 81.' },
        { q: 'Next number: 2, 4, 8, 16, …', options: ['18', '24', '32', '20'], answer: 2, explanation: 'Each term doubles: 16 × 2 = 32.' },
    ],
    english: [
        {
            q: 'Choose the noun: "The girl ran quickly."',
            options: ['ran', 'girl', 'quickly', 'the'],
            answer: 1,
            explanation: '"Girl" names a person.',
        },
        {
            q: 'Plural of "child" is…',
            options: ['childs', 'childes', 'children', 'childrens'],
            answer: 2,
            explanation: '"Children" is the irregular plural.',
        },
        {
            q: 'Opposite of "generous":',
            options: ['kind', 'mean', 'rich', 'brave'],
            answer: 1,
            explanation: 'Mean (stingy) is the antonym of generous.',
        },
        {
            q: 'She ___ to school every day.',
            options: ['go', 'goes', 'going', 'gone'],
            answer: 1,
            explanation: 'Third person singular present takes "goes".',
        },
        {
            q: 'Which is an adverb?',
            options: ['happy', 'happily', 'happiness', 'happier'],
            answer: 1,
            explanation: '"Happily" describes how something is done.',
        },
        {
            q: 'Past tense of "write":',
            options: ['writed', 'wrote', 'written', 'writes'],
            answer: 1,
            explanation: '"Wrote" is the simple past.',
        },
        { q: 'Synonym of "rapid":', options: ['slow', 'fast', 'late', 'weak'], answer: 1, explanation: 'Rapid means fast.' },
        {
            q: 'Pick the correct spelling:',
            options: ['recieve', 'receive', 'receeve', 'riceive'],
            answer: 1,
            explanation: '"i before e except after c".',
        },
    ],
    science: [
        {
            q: 'The basic unit of life is the…',
            options: ['atom', 'cell', 'organ', 'tissue'],
            answer: 1,
            explanation: 'All living things are made of cells.',
        },
        {
            q: 'Water boils at (sea level)…',
            options: ['50 °C', '90 °C', '100 °C', '120 °C'],
            answer: 2,
            explanation: 'Pure water boils at 100 °C at sea level.',
        },
        {
            q: 'Plants make food by…',
            options: ['respiration', 'photosynthesis', 'digestion', 'transpiration'],
            answer: 1,
            explanation: 'Photosynthesis uses light to make glucose.',
        },
        {
            q: 'Which gas do we breathe out most?',
            options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'],
            answer: 1,
            explanation: 'Exhaled air is still mostly nitrogen (~78%).',
        },
        {
            q: 'The SI unit of force is the…',
            options: ['joule', 'watt', 'newton', 'pascal'],
            answer: 2,
            explanation: 'Force is measured in newtons.',
        },
        {
            q: 'Which organ pumps blood?',
            options: ['lungs', 'liver', 'heart', 'kidney'],
            answer: 2,
            explanation: 'The heart pumps blood around the body.',
        },
        {
            q: 'H₂O is the formula for…',
            options: ['salt', 'water', 'oxygen', 'sugar'],
            answer: 1,
            explanation: 'Two hydrogen atoms and one oxygen atom.',
        },
        { q: 'A magnet attracts…', options: ['wood', 'iron', 'plastic', 'glass'], answer: 1, explanation: 'Iron is magnetic.' },
    ],
    ses: [
        {
            q: 'The capital of The Gambia is…',
            options: ['Serekunda', 'Banjul', 'Brikama', 'Basse'],
            answer: 1,
            explanation: 'Banjul is the capital city.',
        },
        { q: 'The Gambia gained independence in…', options: ['1957', '1960', '1965', '1970'], answer: 2, explanation: '18 February 1965.' },
        {
            q: 'The longest river in The Gambia is the…',
            options: ['Niger', 'Gambia River', 'Senegal', 'Volta'],
            answer: 1,
            explanation: 'The River Gambia runs through the country.',
        },
        {
            q: 'ECOWAS stands for Economic Community of…',
            options: ['West African States', 'Eastern African States', 'World African States', 'West Asian States'],
            answer: 0,
            explanation: 'Economic Community of West African States.',
        },
        {
            q: 'Which country surrounds The Gambia?',
            options: ['Mali', 'Guinea', 'Senegal', 'Ghana'],
            answer: 2,
            explanation: 'Senegal surrounds The Gambia on three sides.',
        },
        {
            q: 'The Gambian currency is the…',
            options: ['Cedi', 'Naira', 'Dalasi', 'CFA franc'],
            answer: 2,
            explanation: 'The dalasi (GMD).',
        },
    ],
    agriculture: [
        {
            q: 'Groundnut is mainly grown for…',
            options: ['fibre', 'oil and food', 'timber', 'rubber'],
            answer: 1,
            explanation: 'Groundnuts give oil and food.',
        },
        {
            q: 'Which is a cereal crop?',
            options: ['cassava', 'millet', 'okra', 'mango'],
            answer: 1,
            explanation: 'Millet is a cereal (grass family).',
        },
        {
            q: 'Adding organic matter to soil improves…',
            options: ['erosion', 'soil fertility', 'salinity', 'acidity only'],
            answer: 1,
            explanation: 'Organic matter adds nutrients and structure.',
        },
        {
            q: 'Crop rotation helps to…',
            options: ['increase pests', 'reduce soil fertility', 'control pests and diseases', 'waste land'],
            answer: 2,
            explanation: 'Rotating crops breaks pest cycles.',
        },
        { q: 'A young cow is called a…', options: ['kid', 'calf', 'lamb', 'foal'], answer: 1, explanation: 'Young cattle are calves.' },
        {
            q: 'Which tool is used for tilling?',
            options: ['hoe', 'sickle', 'secateurs', 'knapsack sprayer'],
            answer: 0,
            explanation: 'The hoe loosens soil.',
        },
    ],
};

export function questionsFor(subject: string, count = 8): Question[] {
    const bank = BANK[subject];
    if (!bank) return [];
    return [...bank].sort(() => Math.random() - 0.5).slice(0, Math.min(count, bank.length));
}
