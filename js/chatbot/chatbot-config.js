export const CHATBOT_CONFIG = Object.freeze({
    storageKey: 'huflit_chatbot_position',
    maxSuggestions: 4,
    typingDelay: 420,
    edgeGap: 12,
    dragThreshold: 5,
    panelWidth: 380,
    mobileBreakpoint: 520
});

export const CHATBOT_SUGGESTIONS = [
    'Tôi muốn tìm tài liệu tiếng Anh.',
    'Có tài liệu dành cho người mới bắt đầu không?',
    'Tôi muốn luyện Listening và phát âm.',
    'Gợi ý tài liệu Grammar và Vocabulary.',
    'Tôi muốn làm bài Quiz.',
    'Có tài liệu IELTS hoặc TOEIC không?'
];

export const CHATBOT_INTENTS = [
    {
        id: 'grammar',
        keywords: ['grammar', 'ngu phap', 'tense', 'thì', 'sentence', 'verb', 'clause'],
        terms: ['grammar', 'syntax', 'sentence', 'linguistics', 'writing']
    },
    {
        id: 'vocabulary',
        keywords: ['vocabulary', 'tu vung', 'word', 'lexical', 'collocation'],
        terms: ['vocabulary', 'lexical', 'word', 'terminology', 'business']
    },
    {
        id: 'listening',
        keywords: ['listening', 'nghe', 'pronunciation', 'phat am', 'phonetic', 'phonology'],
        terms: ['listening', 'pronunciation', 'phonetics', 'phonology']
    },
    {
        id: 'speaking',
        keywords: ['speaking', 'noi', 'giao tiep', 'communication', 'presentation'],
        terms: ['speaking', 'communication', 'presentation', 'ielts']
    },
    {
        id: 'reading',
        keywords: ['reading', 'doc hieu', 'doc tai lieu', 'comprehension'],
        terms: ['reading', 'comprehension', 'academic']
    },
    {
        id: 'writing',
        keywords: ['writing', 'viet', 'essay', 'email', 'report'],
        terms: ['writing', 'essay', 'email', 'report', 'academic']
    },
    {
        id: 'ielts',
        keywords: ['ielts'],
        terms: ['ielts']
    },
    {
        id: 'toeic',
        keywords: ['toeic'],
        terms: ['toeic']
    },
    {
        id: 'business',
        keywords: ['business', 'kinh doanh', 'cong viec', 'thuong mai', 'workplace'],
        terms: ['business', 'corporate', 'workplace', 'finance', 'customer']
    }
];

export const chatbotState = {
    dragState: null,
    suppressClickUntil: 0,
    initialized: false,
    responseTimers: new Set()
};
