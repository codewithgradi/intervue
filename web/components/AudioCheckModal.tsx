import React, { useState, useEffect, useRef, useCallback } from "react";

interface AudioCheckModalProps {
  isOpen?: boolean;
  onProceed: () => void;
  promptPhrase?: string;
}

const DEFAULT_PHRASE = "The quick brown fox jumps over the lazy dog.";

export const AudioCheckModal: React.FC<AudioCheckModalProps> = ({
  isOpen = true,
  onProceed,
  promptPhrase = DEFAULT_PHRASE,
}) => {
  const [step, setStep] = useState<"mic" | "speech">("mic");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");
  const [level, setLevel] = useState<number>(0);
  const [listening, setListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>("");
  const [verified, setVerified] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recogRef = useRef<any>(null);

  const stopHardware = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close();
    }
    recogRef.current?.abort();
  }, []);

  const initMic = useCallback(async (selectedId?: string) => {
    try {
      setError("");
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedId ? { deviceId: { exact: selectedId } } : true,
      });
      streamRef.current = stream;

      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const inputs = allDevices.filter((d) => d.kind === "audioinput");
      setDevices(inputs);
      if (!selectedId && inputs[0]?.deviceId) {
        setDeviceId(inputs[0].deviceId);
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const rms = Math.sqrt(
          data.reduce((acc, v) => acc + v * v, 0) / data.length,
        );
        setLevel(Math.min(100, Math.round((rms / 128) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setError("Microphone access denied or unavailable.");
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    initMic();
    return stopHardware;
  }, [isOpen, initMic, stopHardware]);

  const startSpeechCheck = () => {
    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    recogRef.current?.abort();
    setTranscript("");
    setVerified(false);
    setError("");

    const rec = new SpeechRec();
    recogRef.current = rec;
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = true;

    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = (e: { error: string }) => {
      if (e.error !== "aborted") {
        setError("Could not capture voice. Check your microphone and retry.");
      }
      setListening(false);
    };

    rec.onresult = (e: any) => {
      let current = "";
      for (let i = 0; i < e.results.length; i++) {
        current += e.results[i][0].transcript;
      }
      setTranscript(current.trim());

      const normalize = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, "")
          .split(/\s+/)
          .filter(Boolean);
      const targetWords = normalize(promptPhrase);
      const spokenWords = normalize(current);
      const hits = targetWords.filter((w) => spokenWords.includes(w)).length;

      if (targetWords.length > 0 && hits / targetWords.length >= 0.7) {
        setVerified(true);
        rec.stop();
      }
    };

    rec.start();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[440px] rounded-lg border border-zinc-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
          <span className="text-sm font-semibold tracking-tight text-zinc-900">
            Audio Calibration
          </span>
          <span className="font-mono text-xs text-zinc-400">
            0{step === "mic" ? "1" : "2"} / 02
          </span>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {step === "mic" ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Input Device
                </label>
                <select
                  value={deviceId}
                  onChange={(e) => {
                    setDeviceId(e.target.value);
                    initMic(e.target.value);
                  }}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-violet-700"
                >
                  {devices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Microphone ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="font-medium text-zinc-700">Input Gain</span>
                  <span className="font-mono text-zinc-500">{level}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-zinc-100">
                  <div
                    className="h-full bg-violet-700 transition-all duration-75"
                    style={{ width: `${level}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-md border border-zinc-200 border-l-2 border-l-violet-700 bg-zinc-50 p-3">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Read Aloud
                </span>
                <p className="mt-1 text-sm font-medium text-zinc-900">
                  {promptPhrase}
                </p>
              </div>

              <div className="rounded-md border border-zinc-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Heard
                  </span>
                  {verified && (
                    <span className="text-[11px] font-medium text-emerald-700">
                      Matched
                    </span>
                  )}
                </div>
                <p className="mt-1 min-h-[20px] font-mono text-xs text-zinc-700">
                  {transcript ||
                    (listening
                      ? "Listening..."
                      : "Click Start Listening to speak")}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-3">
          {step === "mic" ? (
            <button
              type="button"
              onClick={() => {
                setStep("speech");
                startSpeechCheck();
              }}
              className="rounded-md bg-violet-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-violet-800"
            >
              Continue
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={startSpeechCheck}
                className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {listening ? "Restart" : "Start Listening"}
              </button>
              <button
                type="button"
                disabled={!verified}
                onClick={() => {
                  stopHardware();
                  onProceed();
                }}
                className="rounded-md bg-violet-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Proceed
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AudioCheckModal;
