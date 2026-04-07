const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export class AudioCaptureService {
    constructor() {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        // Removed webkitSpeechRecognition for real-time transcription
        // We will rely on server-side transcription after recording is stopped
    }

    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];
            this.isRecording = true;

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.start();

        } catch (err) {
            console.error("Error accessing microphone:", err);
            throw new Error("Microphone access denied or unavailable.");
        }
    }

    async stopRecording() {
        return new Promise((resolve) => {
            if (!this.mediaRecorder) {
                resolve({ audioBlob: null, transcript: '' });
                return;
            }

            this.isRecording = false;

            this.mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });

                // Stop all tracks to release microphone icon in browser
                this.mediaRecorder.stream.getTracks().forEach(track => track.stop());

                try {
                    // Send the audio blob to our new backend endpoint
                    const formData = new FormData();
                    formData.append('audio', audioBlob, 'recording.webm');

                    const response = await fetch(`${API_BASE_URL}/transcribe`, {
                        method: 'POST',
                        body: formData,
                    });

                    if (!response.ok) {
                        throw new Error(`Transcription failed: ${response.status}`);
                    }

                    const data = await response.json();
                    resolve({
                        audioBlob,
                        transcript: data.transcript,
                        utterances: data.utterances,
                        words: data.words
                    });
                } catch (error) {
                    console.error("Transcription error:", error);
                    resolve({
                        audioBlob,
                        transcript: "",
                        error: error.message
                    });
                }
            };

            this.mediaRecorder.stop();
        });
    }
}

// Global Voice Assistant function remains unchanged
export function speakText(text) {
    if (!('speechSynthesis' in window)) {
        console.warn("Text-to-speech not supported");
        return;
    }

    // Stop any currently playing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    // Try to find a good English voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes('en-US') && v.name.includes('Google')) ||
        voices.find(v => v.lang.includes('en-US')) ||
        voices[0];

    if (preferredVoice) {
        utterance.voice = preferredVoice;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    window.speechSynthesis.speak(utterance);
}
