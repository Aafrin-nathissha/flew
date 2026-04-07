import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import multer from 'multer';
import { createClient } from '@deepgram/sdk';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Global Request Logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Initialize Multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Deepgram API
const deepgramApiKey = process.env.DEEPGRAM_API_KEY;
let deepgram = null;
if (!deepgramApiKey) {
    console.warn("WARNING: Deepgram API Key is missing. Transcription will not work.");
} else {
    deepgram = createClient(deepgramApiKey);
}

// Initialize Gemini API
if (!process.env.VITE_GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    console.warn("WARNING: Gemini API Key is missing from environment variables.");
}
const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey });
const MODEL_NAME = 'gemini-2.5-flash';

const FILLER_WORDS = new Set([
    'um', 'uh', 'like', 'you know', 'actually', 'basically', 'literally', 'hmm', 'so'
]);

const WEAK_WORDS = new Set([
    'thing', 'stuff', 'nice', 'good', 'bad', 'very', 'really', 'maybe', 'just', 'kind of', 'sort of'
]);

const REPETITION_IGNORE = new Set([
    'the', 'a', 'an', 'and', 'to', 'of', 'in', 'is', 'it', 'that', 'for', 'on', 'with', 'this', 'i', 'we', 'you'
]);

function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
}

function normalizeWord(word) {
    return String(word || '')
        .toLowerCase()
        .replace(/[^a-z0-9']/g, '')
        .trim();
}

function formatSeconds(seconds) {
    const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    const min = Math.floor(safe / 60);
    const sec = safe % 60;
    return `${min}:${String(sec).padStart(2, '0')}`;
}

function toWordListFromTranscript(transcript) {
    return transcript
        .split(/\s+/)
        .map((w, idx) => ({ word: normalizeWord(w), start: idx * 1.2 }))
        .filter((w) => w.word);
}

function collectMarkers(words, targetSet) {
    return words
        .filter((w) => targetSet.has(normalizeWord(w.word)))
        .map((w) => ({
            time: formatSeconds(w.start),
            token: normalizeWord(w.word)
        }));
}

function buildRepetitionMarkers(words) {
    const counts = {};
    const positions = {};

    words.forEach((w) => {
        const token = normalizeWord(w.word);
        if (!token || token.length < 3 || REPETITION_IGNORE.has(token)) {
            return;
        }

        counts[token] = (counts[token] || 0) + 1;
        if (!positions[token]) {
            positions[token] = [];
        }
        if (positions[token].length < 4) {
            positions[token].push(formatSeconds(w.start));
        }
    });

    const frequent = Object.entries(counts)
        .filter(([, count]) => count > 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([token, count]) => ({
            token,
            count,
            times: positions[token] || []
        }));

    const repetitionCount = frequent.reduce((sum, item) => sum + item.count, 0);
    return { frequent, repetitionCount };
}

function buildSentenceStarterInsights(utterances = []) {
    const starterMap = {};

    utterances.forEach((u) => {
        if (!u || !u.text) {
            return;
        }

        const firstToken = normalizeWord(u.text.split(/\s+/)[0]);
        if (!firstToken) {
            return;
        }

        if (!starterMap[firstToken]) {
            starterMap[firstToken] = { count: 0, moments: [] };
        }

        starterMap[firstToken].count += 1;
        if (starterMap[firstToken].moments.length < 5) {
            starterMap[firstToken].moments.push({
                time: u.time || formatSeconds(u.start || 0),
                starter: firstToken
            });
        }
    });

    const sorted = Object.entries(starterMap)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 3)
        .map(([token, data]) => ({ token, ...data }));

    return sorted;
}

function buildAnalytics(words = [], utterances = []) {
    const totalWords = Math.max(words.length, 1);
    const fillerMarkers = collectMarkers(words, FILLER_WORDS);
    const weakWordMarkers = collectMarkers(words, WEAK_WORDS);
    const repetitionData = buildRepetitionMarkers(words);
    const sentenceStarters = buildSentenceStarterInsights(utterances);

    const fillerRate = fillerMarkers.length / totalWords;
    const weakRate = weakWordMarkers.length / totalWords;
    const repetitionRate = repetitionData.repetitionCount / totalWords;

    const avgUtteranceLen = utterances.length > 0
        ? utterances.reduce((sum, u) => sum + String(u.text || '').split(/\s+/).filter(Boolean).length, 0) / utterances.length
        : totalWords;

    const accuracy = clamp(Math.round(88 - fillerRate * 120 - weakRate * 80), 30, 99);
    const boldness = clamp(Math.round(55 + Math.min(avgUtteranceLen, 18) * 1.8 - fillerRate * 80), 25, 99);
    const clarity = clamp(Math.round(86 - weakRate * 120 - repetitionRate * 60), 25, 99);
    const confidence = clamp(Math.round((accuracy + boldness + clarity) / 3), 25, 99);
    const concisenessExcess = clamp(Math.round((fillerRate + weakRate + repetitionRate) * 100), 0, 80);

    return {
        summary: {
            totalWords,
            fillerWords: `${fillerMarkers.length} fillers, ${Math.round(fillerRate * 100)}%`,
            weakWords: `${weakWordMarkers.length} weak words, ${Math.round(weakRate * 100)}%`,
            repetition: `${repetitionData.frequent.length} repeated patterns, ${Math.round(repetitionRate * 100)}%`,
            conciseness: `${concisenessExcess}% excess`
        },
        fillerWordMoments: fillerMarkers,
        weakWordMoments: weakWordMarkers,
        repetitionMoments: repetitionData.frequent,
        sentenceStarterInsights: sentenceStarters,
        scores: {
            accuracy,
            boldness,
            clarity,
            confidence
        }
    };
}

// --- Routes ---

// Health Check (Unprotected)
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Fluency backend is running' });
});

// 0. Transcribe Audio (Protected)
app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Audio file is required' });
        }

        if (!deepgram) {
            throw new Error("Deepgram API client is not initialized.");
        }

        const dgResponse = await deepgram.listen.prerecorded.transcribeFile(
            req.file.buffer,
            {
                model: 'nova-2',
                smart_format: true,
                punctuate: true,
                utterances: true,
                mimetype: req.file.mimetype || 'audio/webm'
            }
        );

        if (dgResponse.error) {
            console.error("Deepgram API Error:", dgResponse.error);
            throw new Error(dgResponse.error.message || 'Deepgram API Error');
        }

        const result = dgResponse.result;



        // Extract the full transcript
        let transcript = '';
        let utterances = [];
        let words = [];

        if (result.results && result.results.channels && result.results.channels.length > 0) {
            const primaryAlt = result.results.channels[0].alternatives[0] || {};
            transcript = primaryAlt.transcript || '';

            if (Array.isArray(primaryAlt.words)) {
                words = primaryAlt.words.map((w) => ({
                    word: w.word,
                    start: w.start,
                    end: w.end,
                    confidence: w.confidence
                }));
            }

            if (result.results.utterances) {
                utterances = result.results.utterances.map(u => ({
                    time: formatSeconds(u.start),
                    start: u.start,
                    end: u.end,
                    text: u.transcript
                }));
            }
        }

        return res.json({ transcript, utterances, words });
    } catch (error) {
        console.error("Error transcribing audio. Full Error Object:", JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
        return res.status(500).json({ error: "Failed to transcribe audio" });
    }
});

// 1. Generate Question (Protected)
app.post('/api/question', async (req, res) => {
    try {
        const { topic } = req.body;
        const userId = 'anonymous_user';

        if (!topic) {
            return res.status(400).json({ error: 'Topic is required' });
        }

        const prompt = `You are an expert communication coach. 
    The user wants to practice their English speaking skills and has chosen the topic: "${topic}".
    Generate a single, thought-provoking question related to this topic that will encourage them to speak for 1-2 minutes.
    Keep the question natural, conversational, and engaging.
    Return ONLY the question text without any quotes, preambles, or extra formatting.`;

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });

        const questionText = response.text.trim();

        // 1.1 Ensure user exists in our DB
        await prisma.user.upsert({
            where: { id: userId },
            update: {},
            create: { id: userId }
        });

        // 1.2 Create a new Session for this practice round
        const session = await prisma.session.create({
            data: {
                userId: userId,
                topic: topic,
                question: questionText
            }
        });

        return res.json({ question: questionText, sessionId: session.id });
    } catch (error) {
        console.error("Error generating question:", error);
        return res.status(500).json({ error: "Failed to generate question" });
    }
});

// 2. Enhance Transcript (Protected)
app.post('/api/enhance', async (req, res) => {
    try {
        const { transcript, sessionId, words, utterances } = req.body;
        const userId = 'anonymous_user';

        if (!transcript) {
            return res.status(400).json({ error: 'Transcript is required' });
        }

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required to save recording' });
        }

                const prompt = `You are a strict but supportive communication and fluency coach.
Return ONLY valid JSON with this exact shape:
{
    "feedback": { "good": "...", "bad": "..." },
    "concisedVersion": "...",
    "followUpQuestions": ["...", "..."],
    "pronunciation": "...",
    "tone": ["...", "..."],
    "grammarCorrections": [
        { "original": "...", "corrected": "...", "reason": "..." }
    ],
    "coachOpening": "A warm 1-2 sentence companion-style message to motivate the user"
}

Transcript:
"${transcript}"`;

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            },
        });

        let aiData = {};
        try {
            aiData = JSON.parse(response.text);
        } catch {
            aiData = {
                feedback: {
                    good: 'You stayed on topic and communicated your intent clearly.',
                    bad: 'Use fewer filler words and vary sentence openings to sound more polished.'
                },
                concisedVersion: transcript,
                followUpQuestions: ['Can you explain your point with one example?'],
                pronunciation: 'Slow down slightly and stress key content words.',
                tone: ['Thoughtful'],
                grammarCorrections: [],
                coachOpening: 'Nice attempt. I am your speaking coach, and we can sharpen this answer together.'
            };
        }

        const safeWords = Array.isArray(words) && words.length > 0 ? words : toWordListFromTranscript(transcript);
        const safeUtterances = Array.isArray(utterances) ? utterances : [];
        const analyticsDetailed = buildAnalytics(safeWords, safeUtterances);

        const responseData = {
            transcriptChunks: safeUtterances.length > 0
                ? safeUtterances.map((u) => ({ time: u.time || formatSeconds(u.start || 0), text: u.text || '' }))
                : [{ time: '0:00', text: transcript }],
            feedback: aiData.feedback || {
                good: 'You shared your idea clearly.',
                bad: 'Try to reduce fillers and make your structure tighter.'
            },
            concisedVersion: aiData.concisedVersion || transcript,
            followUpQuestions: Array.isArray(aiData.followUpQuestions) ? aiData.followUpQuestions : [],
            pronunciation: aiData.pronunciation || 'Focus on slowing down and articulating stressed syllables.',
            tone: Array.isArray(aiData.tone) && aiData.tone.length > 0 ? aiData.tone : ['Neutral'],
            grammarCorrections: Array.isArray(aiData.grammarCorrections) ? aiData.grammarCorrections : [],
            coachOpening: aiData.coachOpening || 'Good effort. I can help you improve this answer step by step.',
            analytics: analyticsDetailed.summary,
            analyticsDetailed
        };

        // 2.1 Save the recording to the database
        await prisma.recording.create({
            data: {
                sessionId: sessionId,
                transcript: transcript,
                feedback: {
                    ...responseData.feedback,
                    pronunciation: responseData.pronunciation,
                    tone: responseData.tone,
                    followUpQuestions: responseData.followUpQuestions,
                    grammarCorrections: responseData.grammarCorrections,
                    coachOpening: responseData.coachOpening,
                    transcriptChunks: responseData.transcriptChunks
                },
                analytics: responseData.analyticsDetailed,
                concisedVersion: responseData.concisedVersion || null
            }
        });

        return res.json(responseData);
    } catch (error) {
        console.error("Error enhancing transcript:", error);
        return res.status(500).json({ error: "Failed to enhance transcript" });
    }
});

app.post('/api/coach', async (req, res) => {
    try {
        const { message, transcript, analytics } = req.body;
        if (!message) {
            return res.status(400).json({ error: 'message is required' });
        }

        const prompt = `You are an encouraging AI speaking coach companion.
Keep the response under 120 words.
Be specific, practical, and supportive.

User message: "${message}"
Transcript context: "${transcript || ''}"
Analytics context: ${JSON.stringify(analytics || {})}

Return plain text only.`;

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });

        return res.json({ reply: String(response.text || '').trim() });
    } catch (error) {
        console.error('Error in coach endpoint:', error);
        return res.status(500).json({ error: 'Failed to generate coach reply' });
    }
});

// 3. Rephrase Chunk (Protected)
app.post('/api/rephrase', async (req, res) => {
    try {
        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ error: 'Text to rephrase is required' });
        }

        const prompt = `You are a helpful communication assistant. 
    The user wants to rephrase the following sentence to sound more professional, clear, and concise.
    Provide exactly ONE alternative way to say this sentence. Do not include quotes, preambles, or multiple options.
    
    Original text: "${text}"`;

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });

        return res.json({ rephrased: response.text.trim() });
    } catch (error) {
        console.error("Error rephrasing text:", error);
        return res.status(500).json({ error: "Failed to rephrase text" });
    }
});

// 4. Get History (Protected)
app.get('/api/history', async (req, res) => {
    try {
        const userId = 'anonymous_user';

        const sessions = await prisma.session.findMany({
            where: { userId: userId },
            include: {
                recordings: true
            },
            orderBy: { createdAt: 'desc' }
        });

        return res.json({ sessions });
    } catch (error) {
        console.error("Error fetching history:", error);
        return res.status(500).json({ error: "Failed to fetch recording history" });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
