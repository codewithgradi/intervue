"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function useVoiceInterview(lang = "en-US") {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscriptState] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalBufferRef = useRef("");
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    if (typeof window === "undefined") return;

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    setVoiceSupported(
      Boolean(win.SpeechRecognition || win.webkitSpeechRecognition),
    );

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const setTranscript = useCallback((value: string) => {
    finalBufferRef.current = value.trim();
    setTranscriptState(finalBufferRef.current);
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }
    if (isMountedRef.current) {
      setIsListening(false);
      setInterimTranscript("");
    }
  }, []);

  const cancelSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }
    if (isMountedRef.current) {
      setIsSpeaking(false);
    }
  }, []);

  const resetTranscript = useCallback(() => {
    finalBufferRef.current = "";
    setTranscriptState("");
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(() => {
    if (typeof window === "undefined") return;

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceSupported(false);
      setMicError("Speech recognition is not supported in this browser.");
      return;
    }

    setMicError(null);

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort on inactive instance
    }

    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      if (!isMountedRef.current) return;
      let interim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) {
          finalBufferRef.current = `${finalBufferRef.current} ${piece}`.trim();
          setTranscriptState(finalBufferRef.current);
        } else {
          interim += piece;
        }
      }

      setInterimTranscript(interim.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (!isMountedRef.current) return;
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setMicError(`Microphone recognition error: ${event.error}`);
      }
      setIsListening(false);
      setInterimTranscript("");
    };

    recognition.onend = () => {
      if (!isMountedRef.current) return;
      setIsListening(false);
      setInterimTranscript("");
    };

    try {
      recognition.start();
      setIsListening(true);
    } catch (err) {
      setIsListening(false);
      setMicError(
        err instanceof Error
          ? `Could not start microphone: ${err.message}`
          : "Could not start microphone.",
      );
    }
  }, [lang]);

  const speakQuestion = useCallback(
    (text: string, autoListenAfter = false) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        if (autoListenAfter) {
          startListening();
        }
        return;
      }

      const cleanText = text.trim();
      if (!cleanText) return;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = lang;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        if (isMountedRef.current) {
          setIsSpeaking(true);
        }
      };

      utterance.onend = () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        if (autoListenAfter) {
          startListening();
        }
      };

      utterance.onerror = () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        if (autoListenAfter) {
          startListening();
        }
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
        if (autoListenAfter) {
          startListening();
        }
      }
    },
    [lang, startListening],
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore on unmount
      }
      cancelSpeech();
    };
  }, [cancelSpeech]);

  return {
    isSpeaking,
    isListening,
    transcript,
    setTranscript,
    interimTranscript,
    voiceSupported,
    micError,
    speakQuestion,
    startListening,
    stopListening,
    cancelSpeech,
    resetTranscript,
  };
}
