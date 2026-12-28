import { useRef, useState } from 'react';

/**
 * Reusable browser voice-note recorder (MediaRecorder) for chat threads.
 * Returns { recording, startRecording, stopRecording } where stopRecording()
 * resolves with { blob, durationMs } or null if nothing was captured.
 */
export const useVoiceRecorder = () => {
    const [recording, setRecording] = useState(false);
    const recorderRef = useRef(null);
    const chunksRef = useRef([]);
    const startedAtRef = useRef(0);

    const startRecording = async () => {
        if (recording) return;
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
        const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        chunksRef.current = [];
        startedAtRef.current = Date.now();
        recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorderRef.current = { recorder, stream };
        recorder.start();
        setRecording(true);
    };

    const stopRecording = () =>
        new Promise((resolve) => {
            const current = recorderRef.current;
            if (!current) {
                setRecording(false);
                return resolve(null);
            }
            const { recorder, stream } = current;
            recorder.onstop = () => {
                stream.getTracks().forEach((t) => t.stop());
                recorderRef.current = null;
                setRecording(false);
                const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
                const durationMs = Math.max(500, Date.now() - startedAtRef.current);
                resolve(blob.size > 0 ? { blob, durationMs } : null);
            };
            recorder.stop();
        });

    return { recording, startRecording, stopRecording };
};
