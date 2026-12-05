export const DEMO_FLASHCARDS = [
    {
        id: 'f1',
        subject: 'science',
        term: 'Photosynthesis',
        explanation: 'Green plants use light energy, carbon dioxide and water to make glucose and oxygen in their chloroplasts.',
        topic: 'Plant nutrition',
        createdAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
    },
    {
        id: 'f2',
        subject: 'maths',
        term: 'Pythagoras’ theorem',
        explanation: 'In a right-angled triangle, a² + b² = c², where c is the hypotenuse.',
        topic: 'Geometry',
        createdAt: new Date(Date.now() - 4 * 86400_000).toISOString(),
    },
    {
        id: 'f3',
        subject: 'english',
        term: 'Adverb',
        explanation: 'A word that describes a verb, adjective or another adverb — e.g. quickly, very, often.',
        topic: 'Parts of speech',
        createdAt: new Date(Date.now() - 6 * 86400_000).toISOString(),
    },
];
