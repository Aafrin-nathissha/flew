const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

/**
 * Generates a speaking question based on a topic.
 * @param {string} topic The topic of interest selected by the user.
 * @returns {Promise<string>} The generated question.
 */
export async function getGeneratedQuestion(topic) {
    try {
        const response = await fetch(`${API_BASE_URL}/question`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ topic }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data; // Return full data object to capture sessionId
    } catch (error) {
        console.error("Error generating question from backend:", error);
        throw new Error("Failed to generate question.");
    }
}

/**
 * Enhances the given transcript by providing structured analytics, chunks, and feedback.
 * @param {string} transcript The original, raw transcript.
 * @returns {Promise<Object>}
 */
export async function enhanceTranscript(transcript, sessionId, words = [], utterances = []) {
    try {
        const response = await fetch(`${API_BASE_URL}/enhance`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ transcript, sessionId, words, utterances }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error enhancing transcript from backend:", error);
        throw new Error("Failed to enhance transcript.");
    }
}

/**
 * Sends a user message to the AI coach companion using current transcript context.
 * @param {string} message
 * @param {string} transcript
 * @param {Object} analytics
 * @returns {Promise<string>}
 */
export async function askCoach(message, transcript = '', analytics = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}/coach`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message, transcript, analytics }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.reply;
    } catch (error) {
        console.error('Error from coach endpoint:', error);
        throw new Error('Failed to get coach response.');
    }
}

/**
 * Rephrases a specific chunk of text to be more polite, formal, or concise.
 * @param {string} text The specific text to rephrase.
 * @returns {Promise<string>}
 */
export async function rephraseChunk(text) {
    try {
        const response = await fetch(`${API_BASE_URL}/rephrase`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.rephrased;
    } catch (error) {
        console.error("Error rephrasing text from backend:", error);
        throw new Error("Failed to rephrase text.");
    }
}

/**
 * Fetches the user's past sessions and recordings.
 * @returns {Promise<Object>}
 */
export async function getHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/history`, {
            method: 'GET'
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.sessions;
    } catch (error) {
        console.error("Error fetching history from backend:", error);
        throw new Error("Failed to fetch history.");
    }
}
