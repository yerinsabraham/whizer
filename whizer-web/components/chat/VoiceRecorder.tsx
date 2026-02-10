"use client";

import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from "react";
import { motion } from "framer-motion";
import { apiCall } from "@/services/api/client";

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
  onError: (error: string) => void;
  onRecordingChange?: (isRecording: boolean) => void;
  onTranscribingChange?: (isTranscribing: boolean) => void;
}

export interface VoiceRecorderHandle {
  startRecording: () => void;
  stopRecording: () => void;
  isRecording: boolean;
}

const VoiceRecorder = forwardRef<VoiceRecorderHandle, VoiceRecorderProps>(
  ({ onTranscript, onError, onRecordingChange, onTranscribingChange }, ref) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(new Array(5).fill(0));
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSoundTimeRef = useRef<number>(Date.now());
  
  // Silence detection settings
  const SILENCE_THRESHOLD = 0.01; // Audio level below this is considered silence
  const SILENCE_DURATION = 2000; // Auto-stop after 2 seconds of silence

  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    startRecording: () => {
      if (!isRecording) {
        startRecording();
      }
    },
    stopRecording: () => {
      if (isRecording) {
        stopRecording();
      }
    },
    isRecording,
  }));

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const visualizeAudio = () => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    // Sample 5 frequency ranges for visualization
    const sampleSize = Math.floor(dataArray.length / 5);
    const levels = [];
    let maxLevel = 0;
    
    for (let i = 0; i < 5; i++) {
      const start = i * sampleSize;
      const slice = dataArray.slice(start, start + sampleSize);
      const average = slice.reduce((a, b) => a + b, 0) / slice.length;
      const normalized = average / 255;
      levels.push(normalized);
      maxLevel = Math.max(maxLevel, normalized);
    }

    setAudioLevels(levels);
    
    // Silence detection: check if audio level is below threshold
    if (maxLevel > SILENCE_THRESHOLD) {
      // Sound detected, reset silence timer
      lastSoundTimeRef.current = Date.now();
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }
    } else if (!silenceTimeoutRef.current) {
      // Silence detected, start countdown
      const silenceDuration = Date.now() - lastSoundTimeRef.current;
      if (silenceDuration >= SILENCE_DURATION) {
        // Auto-stop recording after sustained silence
        stopRecording();
        return; // Don't continue animation loop
      }
    }
    
    animationFrameRef.current = requestAnimationFrame(visualizeAudio);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Reset silence detection
      lastSoundTimeRef.current = Date.now();
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }

      // Setup audio context and analyser for visualization
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      // Setup media recorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
        
        // Cleanup
        stream.getTracks().forEach(track => track.stop());
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close();
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      onRecordingChange?.(true);
      visualizeAudio();
    } catch (err) {
      console.error('Error accessing microphone:', err);
      onError('Failed to access microphone. Please grant permission.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      onRecordingChange?.(false);
      
      // Clear silence detection timer
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }
      
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      setAudioLevels(new Array(5).fill(0));
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    onTranscribingChange?.(true);
    
    try {
      // Convert blob to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const base64 = reader.result as string;
          // Remove the data URL prefix (e.g., "data:audio/webm;base64,")
          const base64Data = base64.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
      });
      
      reader.readAsDataURL(audioBlob);
      const audioBase64 = await base64Promise;

      // Call API endpoint
      const data = await apiCall<{ success: boolean; text: string }>("/transcribeAudio", {
        body: { audioBase64 },
      });
      
      if (data.success) {
        onTranscript(data.text);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to transcribe audio. Please try again.';
      console.error('Transcription error:', err);
      onError(errorMessage);
    } finally {
      setIsTranscribing(false);
      onTranscribingChange?.(false);
      setIsRecording(false);
    }
  };

  const handleClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center text-center py-12 md:py-16 px-4 min-h-[60vh]"
    >
      {/* Record Button */}
      <motion.button
        onClick={handleClick}
        className="relative w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-[rgba(86,229,164,0.3)] to-[rgba(86,229,164,0.15)] border-2 border-[rgba(86,229,164,0.4)] flex items-center justify-center mb-6 md:mb-8 transition-all duration-300"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        {/* Pulse animation rings (only when not recording) */}
        {!isRecording && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-[rgba(86,229,164,0.6)]"
              animate={{
                scale: [1, 1.3, 1.3, 1],
                opacity: [0.8, 0, 0, 0.8],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-[rgba(86,229,164,0.6)]"
              animate={{
                scale: [1, 1.3, 1.3, 1],
                opacity: [0.8, 0, 0, 0.8],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.7,
              }}
            />
          </>
        )}
        
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-full bg-[rgba(86,229,164,0.3)] blur-2xl opacity-60" />
        
        {/* Microphone Icon or Waveform */}
        {isRecording ? (
          <div className="relative z-10 flex items-center justify-center gap-1">
            {audioLevels.map((level, index) => (
              <motion.div
                key={index}
                className="w-1 md:w-1.5 bg-[#56E5A4] rounded-full"
                animate={{
                  height: `${Math.max(8, level * 40 + 8)}px`,
                }}
                transition={{
                  duration: 0.1,
                  ease: "easeOut",
                }}
              />
            ))}
          </div>
        ) : (
          <svg 
            className="relative z-10 w-10 h-10 md:w-12 md:h-12 text-[#56E5A4]" 
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
          </svg>
        )}
        
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-full bg-[rgba(86,229,164,0.3)] blur-2xl opacity-60" />
      </motion.button>

      {/* Text */}
      <h3 className="text-xl md:text-2xl font-semibold text-white mb-3 md:mb-4">
        {isTranscribing ? 'Transcribing...' : isRecording ? 'Listening...' : 'Tap to speak'}
      </h3>
      <p className="text-sm md:text-base text-[rgba(255,255,255,0.6)] max-w-md mx-auto leading-relaxed">
        {isTranscribing
          ? 'Converting your voice to text...'
          : isRecording 
          ? 'Speak naturally to send money, pay bills, or ask anything' 
          : 'Record to send money, buy airtime, pay bills, or ask anything about your finances'
        }
      </p>

      {/* Transcribing indicator */}
      {isTranscribing && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-[rgba(86,229,164,0.1)] border border-[rgba(86,229,164,0.2)] rounded-full"
        >
          <div className="flex gap-1">
            <span className="w-2 h-2 bg-[#56E5A4] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2 h-2 bg-[#56E5A4] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2 h-2 bg-[#56E5A4] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span className="text-sm text-[#56E5A4]">Processing...</span>
        </motion.div>
      )}

      {/* Example phrases */}
      {!isRecording && !isTranscribing && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8 md:mt-10 space-y-2 max-w-md"
        >
          <p className="text-[10px] md:text-xs text-[rgba(255,255,255,0.4)] uppercase tracking-wide font-semibold mb-3 md:mb-4">
            Try saying
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              'Send 5,000 naira to John',
              'Transfer money to my MTN account',
              'What did I spend today?',
            ].map((example) => (
              <div
                key={example}
                className="px-3 md:px-4 py-2 rounded-full bg-[rgba(255,255,255,0.04)] border border-[rgba(86,229,164,0.12)] text-[11px] md:text-xs text-[rgba(255,255,255,0.6)]"
              >
                &quot;{example}&quot;
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
});

VoiceRecorder.displayName = "VoiceRecorder";

export default VoiceRecorder;
