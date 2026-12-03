import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import type { YogaPose } from '../lib/personalization';
import type { UserProfile } from '../types/wellness';

interface YogaPoseDetectorProps {
  profile: UserProfile;
  poses: YogaPose[];
  selectedPose: YogaPose;
  onSelectPose: (pose: YogaPose) => void;
  voiceEnabled: boolean;
}

interface PoseAnalysisResult {
  personVisible: boolean;
  detectedMatch: boolean;
  alignmentScore: number;
  summary: string;
  strengths: string[];
  corrections: string[];
  safetyTip: string;
}

export const YogaPoseDetector: React.FC<YogaPoseDetectorProps> = ({
  profile,
  poses,
  selectedPose,
  onSelectPose,
  voiceEnabled,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [autoLoop, setAutoLoop] = useState(false);
  const [analysis, setAnalysis] = useState<PoseAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const stopCamera = () => {
    setAutoLoop(false);
    setCameraActive(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Camera permission denied. Please allow camera access in browser settings.';
      setCameraError(msg);
    }
  };

  const speakFeedback = (result: PoseAnalysisResult) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const cue = result.corrections[0] || result.summary;
    const utter = new SpeechSynthesisUtterance(cue);
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current || !cameraActive || analyzing) return;
    const video = videoRef.current;
    if (video.readyState < 2) return;

    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const canvas = canvasRef.current;
      canvas.width = 480;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);

      const resp = await fetch('/api/yoga/analyze-pose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: 'image/jpeg',
          targetPoseName: selectedPose.name,
          userContext: {
            age: profile.age,
            fitnessLevel: profile.fitnessLevel,
            pregnancyStatus: profile.pregnancyStatus,
            healthConditions: profile.healthConditions,
          },
        }),
      });

      const rawBody = await resp.text();
      let payload: { analysis?: PoseAnalysisResult; error?: string } = {};
      try {
        payload = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        throw new Error('Pose analysis service is temporarily busy. Please try again.');
      }
      if (!resp.ok || !payload.analysis) {
        throw new Error(payload.error || 'Unable to analyze posture right now.');
      }
      setAnalysis(payload.analysis);
      speakFeedback(payload.analysis);
    } catch (err: unknown) {
      setAnalysisError(err instanceof Error ? err.message : 'Pose check failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    if (!autoLoop || !cameraActive) return;
    const id = window.setInterval(() => {
      captureAndAnalyze();
    }, 6500);
    return () => window.clearInterval(id);
  }, [autoLoop, cameraActive, selectedPose.id]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Live Camera Feed */}
      <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-600" />
              <span>AI Camera Yoga Pose Check</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time posture feedback and alignment corrections · Frames are never saved
            </p>
          </div>

          <select
            value={selectedPose.id}
            onChange={(e) => {
              const found = poses.find((p) => p.id === e.target.value);
              if (found) onSelectPose(found);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
          >
            {poses.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover -scale-x-100 ${cameraActive ? 'block' : 'hidden'}`}
          />
          {!cameraActive && (
            <div className="text-center p-6 space-y-3 max-w-sm">
              <Camera className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-200">
                Position your camera so your shoulders, torso, and stance are visible
              </p>
              <p className="text-xs text-slate-400">
                Target pose: {selectedPose.name}
              </p>
              <button
                type="button"
                onClick={startCamera}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Enable Camera
              </button>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {cameraError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {cameraError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {cameraActive && (
              <>
                <button
                  type="button"
                  onClick={captureAndAnalyze}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{analyzing ? 'Analyzing Posture...' : 'Check Pose Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutoLoop((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium ${
                    autoLoop
                      ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${autoLoop ? 'animate-spin' : ''}`} />
                  <span>{autoLoop ? 'Live Auto-Check: On' : 'Live Auto-Check: Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Stop Camera</span>
                </button>
              </>
            )}
          </div>

          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            On-demand frame check only
          </span>
        </div>
      </div>

      {/* Real-Time Posture Feedback Panel */}
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div>
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Posture Feedback
          </p>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {selectedPose.name}
          </h3>
        </div>

        {analysisError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {analysisError}
          </div>
        )}

        {!analysis ? (
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <p>
              Enable your camera and tap <strong>Check Pose Now</strong> (or turn on Live Auto-Check) to receive real-time alignment feedback.
            </p>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <p className="font-semibold text-slate-900 dark:text-slate-100">Reference Cues:</p>
              <ul className="list-disc pl-4 space-y-1">
                {selectedPose.steps.slice(0, 3).map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500">Alignment Match</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {!analysis.personVisible
                    ? 'Adjust camera framing'
                    : analysis.detectedMatch
                    ? 'Pose detected accurately'
                    : 'Form adjustments suggested'}
                </p>
              </div>
              <span className="text-2xl font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {analysis.alignmentScore}/100
              </span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {analysis.summary}
            </p>

            {analysis.strengths.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  What looks good
                </p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {analysis.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {analysis.corrections.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  Gentle Corrections
                </p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                  {analysis.corrections.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {analysis.safetyTip && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
                <strong>Safety Note:</strong> {analysis.safetyTip}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
