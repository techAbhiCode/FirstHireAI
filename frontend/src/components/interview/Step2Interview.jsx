import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FiArrowRight,
  FiClock,
  FiMessageSquare,
  FiMic,
  FiMicOff,
  FiCamera,
  FiCameraOff,
  FiCode,
  FiVolume2,
  FiRefreshCw,
  FiTrash2,
  FiAlertTriangle,
  FiCheckCircle,
  FiSliders,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Timer from "./Timer";
import maleVideo from "../../assets/male-ai.mp4";
import femaleVideo from "../../assets/female-ai.mp4";
import CodeEditorPanel from "./CodeEditorPanel";
import { submitAnswer, transcribeAudio } from "../../api/interview.api";

const DIFFICULTY_STYLES = {
  easy: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  hard: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const hasSpeechRecognitionApi = () =>
  typeof window !== "undefined" &&
  Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

const hasMediaRecorderApi = () =>
  typeof window !== "undefined" &&
  typeof MediaRecorder !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia);

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

function Step2Interview({ interviewData, user }) {
  const navigate = useNavigate();

  // ── Interview State ──
  const [question, setQuestion] = useState(interviewData.question);
  const [currentIndex, setCurrentIndex] = useState(interviewData.currentQuestion || 0);
  const [answer, setAnswer] = useState("");
  const [interimText, setInterimText] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [timeLeft, setTimeLeft] = useState(interviewData.question?.timer || 60);
  const [timerActive, setTimerActive] = useState(true);

  // ── Media & Speech UI State ──
  const [speechSupported] = useState(
    () => hasSpeechRecognitionApi() || hasMediaRecorderApi()
  );
  // Start in cloud mode immediately if SpeechRecognition is missing; Brave auto-switches on Brave/network error
  const [sttMode, setSttMode] = useState(() =>
    hasSpeechRecognitionApi() ? "browser" : "cloud"
  );
  const [micOn, setMicOn] = useState(
    () => hasSpeechRecognitionApi() || hasMediaRecorderApi()
  );
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speechError, setSpeechError] = useState(() =>
    hasSpeechRecognitionApi() || hasMediaRecorderApi()
      ? ""
      : "Voice recording is unavailable in this browser. Type your answer below."
  );
  const [speechLang, setSpeechLang] = useState("en-IN");
  const [micLevel, setMicLevel] = useState(0);

  const [cameraOn, setCameraOn] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);

  // ── AI Voice State ──
  const [isAIPlaying, setIsAIPlaying] = useState(false);
  const [subtitle, setSubtitle] = useState("");
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [voiceGender, setVoiceGender] = useState("female");
  const [voicesLoaded, setVoicesLoaded] = useState(
    () => typeof window === "undefined" || !window.speechSynthesis
  );
  const [introSpoken, setIntroSpoken] = useState(false);

  // ── Refs ──
  const aiVideoRef = useRef(null);
  const userVideoRef = useRef(null);
  const recognitionRef = useRef(null);
  const recognitionActiveRef = useRef(false);
  const restartTimerRef = useRef(null);
  const startListeningRef = useRef(null);

  // Cloud MediaRecorder / VAD refs
  const mediaRecorderRef = useRef(null);
  const recorderChunksRef = useRef([]);
  const segmentStartRef = useRef(0);
  const lastSpeechAtRef = useRef(0);
  const spokeInSegmentRef = useRef(false);
  const discardSegmentRef = useRef(false);
  const vadIntervalRef = useRef(null);

  const camStreamRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  const sttModeRef = useRef(sttMode);
  const micOnRef = useRef(micOn);
  const isAIPlayingRef = useRef(isAIPlaying);
  const loadingRef = useRef(loading);
  const speechLangRef = useRef(speechLang);
  const unmountedRef = useRef(false);

  useEffect(() => {
    sttModeRef.current = sttMode;
  }, [sttMode]);

  useEffect(() => {
    micOnRef.current = micOn;
  }, [micOn]);

  useEffect(() => {
    isAIPlayingRef.current = isAIPlaying;
  }, [isAIPlaying]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    speechLangRef.current = speechLang;
  }, [speechLang]);

  // Detect Brave browser upfront (Brave blocks Google's Web Speech cloud service)
  useEffect(() => {
    let active = true;
    const detectBrave = async () => {
      try {
        if (navigator.brave && (await navigator.brave.isBrave())) {
          if (active && hasMediaRecorderApi()) {
            sttModeRef.current = "cloud";
            setSttMode("cloud");
          }
        }
      } catch (err) {
        console.debug("Brave check ignored:", err);
      }
    };
    detectBrave();
    return () => {
      active = false;
    };
  }, []);

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;
  const userName = user?.name || "Candidate";
  const userInitial = userName.charAt(0).toUpperCase();
  const progress = ((currentIndex + 1) / Math.max(1, interviewData.totalQuestions || 1)) * 100;
  const difficultyKey = String(question?.difficulty || "medium").toLowerCase();
  const difficultyClass =
    DIFFICULTY_STYLES[difficultyKey] || "bg-white/10 text-white/75 border-white/15";

  // ── Audio Level Monitor + VAD activity tracker ──
  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (err) {
        console.debug("AudioContext close ignored:", err);
      }
      audioCtxRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startAudioMonitor = useCallback(async () => {
    if (audioStreamRef.current) return true;
    if (!navigator.mediaDevices?.getUserMedia) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (unmountedRef.current || !micOnRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      audioStreamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        audioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (unmountedRef.current || !audioStreamRef.current) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const level = Math.min(100, Math.round(((sum / data.length) / 90) * 100));
          setMicLevel(level);
          if (level > 5) {
            spokeInSegmentRef.current = true;
            lastSpeechAtRef.current = Date.now();
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }
      return true;
    } catch (err) {
      const msg =
        err?.name === "NotAllowedError"
          ? "Microphone permission denied. Please allow mic access in browser settings."
          : err?.name === "NotFoundError"
          ? "No microphone device found. Connect a mic or type your answer."
          : "Unable to access microphone. Check audio permissions.";
      setSpeechError(msg);
      setMicOn(false);
      return false;
    }
  }, []);

  // ── Cloud MediaRecorder Helpers (Brave / Firefox / Fallback) ──
  const clearVadInterval = () => {
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
  };

  const stopCloudRecorder = useCallback((discard = true) => {
    clearVadInterval();
    discardSegmentRef.current = discard;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch (err) {
        console.debug("MediaRecorder stop ignored:", err);
      }
    }
    mediaRecorderRef.current = null;
  }, []);

  const startCloudRecorder = useCallback(async () => {
    if (unmountedRef.current) return;
    if (!micOnRef.current || isAIPlayingRef.current || loadingRef.current) return;
    if (!hasMediaRecorderApi()) {
      setSpeechError("Audio recording is unavailable in this browser.");
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      return;
    }

    const ok = await startAudioMonitor();
    if (!ok || !audioStreamRef.current) return;
    if (!micOnRef.current || isAIPlayingRef.current || loadingRef.current) return;

    const preferredTypes = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ];
    const mimeType =
      preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || "";

    try {
      const recorder = mimeType
        ? new MediaRecorder(audioStreamRef.current, { mimeType })
        : new MediaRecorder(audioStreamRef.current);

      recorderChunksRef.current = [];
      spokeInSegmentRef.current = false;
      discardSegmentRef.current = false;
      segmentStartRef.current = Date.now();
      lastSpeechAtRef.current = 0;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recorderChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        clearVadInterval();
        const shouldDiscard = discardSegmentRef.current;
        const hadSpeech = spokeInSegmentRef.current;
        const chunks = recorderChunksRef.current;
        const rawMime = recorder.mimeType || mimeType || "audio/webm";
        const cleanMime = rawMime.split(";")[0].trim() || "audio/webm";

        mediaRecorderRef.current = null;

        // Immediately resume recording next window so no speech between pauses is lost
        if (
          !unmountedRef.current &&
          sttModeRef.current === "cloud" &&
          micOnRef.current &&
          !isAIPlayingRef.current &&
          !loadingRef.current
        ) {
          setTimeout(() => startListeningRef.current?.(), 80);
        } else if (!unmountedRef.current) {
          setIsListening(false);
        }

        if (!shouldDiscard && hadSpeech && chunks.length > 0) {
          const blob = new Blob(chunks, { type: cleanMime });
          if (blob.size > 500) {
            try {
              setIsTranscribing(true);
              const audioBase64 = await blobToBase64(blob);
              const res = await transcribeAudio({
                audioBase64,
                mimeType: cleanMime,
                language: speechLangRef.current,
              });

              if (res?.success === false) {
                if (!unmountedRef.current) {
                  if (res.code === "RATE_LIMIT") {
                    // Stop hammering Groq Whisper on 429; switch to browser STT if usable, else notify cleanly
                    if (hasSpeechRecognitionApi() && !navigator.brave) {
                      sttModeRef.current = "browser";
                      setSttMode("browser");
                      setSpeechError("Cloud voice token limit reached — switched to browser voice.");
                      setTimeout(() => startListeningRef.current?.(), 200);
                    } else {
                      stopCloudRecorder(true);
                      setIsListening(false);
                      setSpeechError(
                        "Cloud voice token limit reached. You can still type your answer below or click Reconnect Mic shortly."
                      );
                    }
                  } else {
                    setSpeechError(res.message || "Cloud voice transcription failed.");
                  }
                }
              } else {
                const text = res?.text?.trim();
                if (text && !unmountedRef.current) {
                  setAnswer((prev) => {
                    const trimmed = prev.trimEnd();
                    return trimmed ? `${trimmed} ${text}` : text;
                  });
                  setSpeechError("");
                }
              }
            } catch (err) {
              if (!unmountedRef.current) {
                setSpeechError(err?.message || "Speech transcription request failed.");
              }
            } finally {
              if (!unmountedRef.current) setIsTranscribing(false);
            }
          }
        }
      };

      mediaRecorderRef.current = recorder;
      // Record without timeslice so every stopped segment has a complete, valid WebM header
      recorder.start();
      setIsListening(true);
      setSpeechError("");

      // VAD segment watcher: flush on ~1.1s pause after speech, or every 6s max
      clearVadInterval();
      vadIntervalRef.current = setInterval(() => {
        const rec = mediaRecorderRef.current;
        if (!rec || rec.state !== "recording") return;

        const now = Date.now();
        const elapsed = now - segmentStartRef.current;
        const silenceSinceSpeech = lastSpeechAtRef.current
          ? now - lastSpeechAtRef.current
          : 0;

        if (spokeInSegmentRef.current && (silenceSinceSpeech >= 1100 || elapsed >= 6500)) {
          discardSegmentRef.current = false;
          rec.stop();
        } else if (!spokeInSegmentRef.current && elapsed >= 5000) {
          discardSegmentRef.current = true;
          rec.stop();
        }
      }, 250);
    } catch (err) {
      console.debug("MediaRecorder start failed:", err);
      setIsListening(false);
    }
  }, [startAudioMonitor, stopCloudRecorder]);

  // ── Unified Stop / Start Listening ──
  const clearRestartTimer = () => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const stopRecognition = useCallback(
    (flushCloud = false) => {
      clearRestartTimer();
      setInterimText("");
      if (recognitionRef.current && recognitionActiveRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {
          console.debug("Recognition stop ignored:", err);
        }
      }
      recognitionActiveRef.current = false;
      stopCloudRecorder(!flushCloud);
      setIsListening(false);
    },
    [stopCloudRecorder]
  );

  const startRecognition = useCallback(async () => {
    if (unmountedRef.current) return;
    if (!micOnRef.current || isAIPlayingRef.current || loadingRef.current) return;

    if (sttModeRef.current === "cloud") {
      await startCloudRecorder();
      return;
    }

    if (!recognitionRef.current) {
      sttModeRef.current = "cloud";
      setSttMode("cloud");
      await startCloudRecorder();
      return;
    }
    if (recognitionActiveRef.current) return;

    const ok = await startAudioMonitor();
    if (!ok) return;
    if (!micOnRef.current || isAIPlayingRef.current || loadingRef.current) return;

    clearRestartTimer();
    try {
      recognitionRef.current.lang = speechLangRef.current;
      recognitionRef.current.start();
    } catch (err) {
      if (err?.name === "InvalidStateError") {
        restartTimerRef.current = setTimeout(() => {
          startListeningRef.current?.();
        }, 250);
      }
    }
  }, [startAudioMonitor, startCloudRecorder]);

  useEffect(() => {
    startListeningRef.current = startRecognition;
  }, [startRecognition]);

  // ── Initialize Browser SpeechRecognition (with instant Cloud fallback for Brave) ──
  useEffect(() => {
    unmountedRef.current = false;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = speechLangRef.current;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      recognitionActiveRef.current = true;
      setIsListening(true);
      setSpeechError("");
    };

    rec.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalChunk += transcript + " ";
        } else {
          interimChunk += transcript;
        }
      }

      if (finalChunk.trim()) {
        const cleanChunk = finalChunk.trim();
        setAnswer((prev) => {
          const trimmedPrev = prev.trimEnd();
          if (!trimmedPrev) return cleanChunk;
          return `${trimmedPrev} ${cleanChunk}`;
        });
      }
      setInterimText(interimChunk.trim());
    };

    rec.onerror = (event) => {
      const code = event.error;
      if (code === "no-speech" || code === "aborted") {
        return;
      }
      // Brave blocks Google's SpeechRecognition backend with "network" or "service-not-allowed":
      // automatically switch to Cloud Whisper STT so Brave works seamlessly!
      if ((code === "network" || code === "service-not-allowed") && hasMediaRecorderApi()) {
        recognitionActiveRef.current = false;
        try {
          rec.abort();
        } catch (err) {
          console.debug("Abort ignored:", err);
        }
        sttModeRef.current = "cloud";
        setSttMode("cloud");
        setSpeechError("");
        setTimeout(() => startListeningRef.current?.(), 150);
        return;
      }
      if (code === "not-allowed") {
        recognitionActiveRef.current = false;
        setIsListening(false);
        setMicOn(false);
        stopAudioMonitor();
        setSpeechError("Microphone permission blocked. Allow mic access in browser settings.");
        return;
      }
      if (code === "audio-capture") {
        recognitionActiveRef.current = false;
        setIsListening(false);
        setMicOn(false);
        stopAudioMonitor();
        setSpeechError("No working microphone detected. Check your input device.");
      }
    };

    rec.onend = () => {
      recognitionActiveRef.current = false;
      setInterimText("");

      if (
        !unmountedRef.current &&
        sttModeRef.current === "browser" &&
        micOnRef.current &&
        !isAIPlayingRef.current &&
        !loadingRef.current
      ) {
        setIsListening(false);
        clearRestartTimer();
        restartTimerRef.current = setTimeout(() => {
          startListeningRef.current?.();
        }, 200);
      } else if (sttModeRef.current === "browser") {
        setIsListening(false);
      }
    };

    recognitionRef.current = rec;

    return () => {
      unmountedRef.current = true;
      clearRestartTimer();
      clearVadInterval();
      try {
        rec.onend = null;
        rec.onerror = null;
        rec.onresult = null;
        rec.abort();
      } catch (err) {
        console.debug("Recognition abort ignored:", err);
      }
      stopCloudRecorder(true);
      stopAudioMonitor();
    };
  }, [stopAudioMonitor, stopCloudRecorder]);

  // ── Load TTS Voices ──
  useEffect(() => {
    if (!window.speechSynthesis) return;

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return false;
      const preferredFemale = voices.find((v) =>
        /zira|samantha|aria|jenny|neerja|heera|female/i.test(v.name)
      );
      const preferredMale = voices.find((v) =>
        /david|mark|guy|prabhat|ravi|male/i.test(v.name)
      );

      if (preferredFemale) {
        setSelectedVoice(preferredFemale);
        setVoiceGender("female");
      } else if (preferredMale) {
        setSelectedVoice(preferredMale);
        setVoiceGender("male");
      } else {
        setSelectedVoice(voices[0]);
      }
      setVoicesLoaded(true);
      return true;
    };

    const initialTimer = setTimeout(() => {
      const found = pickVoice();
      if (!found) {
        setTimeout(() => setVoicesLoaded(true), 1000);
      }
    }, 0);

    window.speechSynthesis.onvoiceschanged = pickVoice;

    return () => {
      clearTimeout(initialTimer);
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const handleVoiceGenderToggle = () => {
    const nextGender = voiceGender === "female" ? "male" : "female";
    setVoiceGender(nextGender);
    const voices = window.speechSynthesis?.getVoices() || [];
    if (voices.length) {
      const match =
        nextGender === "male"
          ? voices.find((v) => /david|mark|guy|prabhat|ravi|male/i.test(v.name))
          : voices.find((v) => /zira|samantha|aria|jenny|neerja|heera|female/i.test(v.name));
      if (match) setSelectedVoice(match);
    }
  };

  const handleLanguageChange = (lang) => {
    setSpeechLang(lang);
    speechLangRef.current = lang;
    if (micOn && !isAIPlaying && !loading) {
      stopRecognition(false);
      setTimeout(() => startRecognition(), 220);
    }
  };

  const handleSttModeToggle = () => {
    const next = sttMode === "cloud" && hasSpeechRecognitionApi() ? "browser" : "cloud";
    stopRecognition(false);
    sttModeRef.current = next;
    setSttMode(next);
    setSpeechError("");
    if (micOn && !isAIPlaying && !loading) {
      setTimeout(() => startRecognition(), 220);
    }
  };

  // ── Toggle Mic ──
  const toggleMic = async () => {
    if (!speechSupported) return;
    setSpeechError("");
    if (micOn) {
      setMicOn(false);
      micOnRef.current = false;
      stopRecognition(true);
      stopAudioMonitor();
    } else {
      setMicOn(true);
      micOnRef.current = true;
      if (!isAIPlayingRef.current) {
        await startRecognition();
      }
    }
  };

  // ── Toggle Camera ──
  const toggleCamera = async () => {
    if (cameraOn) {
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      setCameraOn(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        camStreamRef.current = stream;
        setCameraOn(true);
        setTimeout(() => {
          if (userVideoRef.current) userVideoRef.current.srcObject = stream;
        }, 80);
      } catch {
        setCameraOn(false);
      }
    }
  };

  // ── Speak Text via SpeechSynthesis ──
  const speakText = useCallback(
    (text) =>
      new Promise((resolve) => {
        if (!window.speechSynthesis || !text?.trim()) {
          isAIPlayingRef.current = false;
          setIsAIPlaying(false);
          if (micOnRef.current) startRecognition();
          resolve();
          return;
        }

        window.speechSynthesis.cancel();
        let finished = false;
        let safetyTimer = null;

        const finish = () => {
          if (finished) return;
          finished = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          aiVideoRef.current?.pause();
          if (aiVideoRef.current) aiVideoRef.current.currentTime = 0;
          isAIPlayingRef.current = false;
          setIsAIPlaying(false);
          if (micOnRef.current && !loadingRef.current) {
            setTimeout(() => startRecognition(), 220);
          }
          setTimeout(() => {
            if (!unmountedRef.current) setSubtitle("");
            resolve();
          }, 250);
        };

        setTimeout(() => {
          if (unmountedRef.current) {
            finish();
            return;
          }
          const utter = new SpeechSynthesisUtterance(text);
          if (selectedVoice) utter.voice = selectedVoice;
          utter.rate = 0.96;
          utter.pitch = 1.02;
          utter.volume = 1;

          utter.onstart = () => {
            isAIPlayingRef.current = true;
            setIsAIPlaying(true);
            stopRecognition(false);
            aiVideoRef.current?.play().catch(() => {});
          };
          utter.onend = finish;
          utter.onerror = finish;

          const estimatedMs = Math.max(4500, text.split(/\s+/).length * 550 + 3000);
          safetyTimer = setTimeout(finish, estimatedMs);

          setSubtitle(text);
          isAIPlayingRef.current = true;
          setIsAIPlaying(true);
          stopRecognition(false);
          window.speechSynthesis.speak(utter);
        }, 140);
      }),
    [selectedVoice, startRecognition, stopRecognition]
  );

  // ── Welcome + First Question once voices are ready ──
  useEffect(() => {
    if (!voicesLoaded || introSpoken) return;
    const timer = setTimeout(async () => {
      setIntroSpoken(true);
      await speakText(`Welcome ${userName.split(" ")[0]}! Let's begin your interview.`);
      await new Promise((r) => setTimeout(r, 450));
      await speakText(question?.question);
    }, 550);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voicesLoaded]);

  // ── Speak subsequent questions ──
  useEffect(() => {
    if (!introSpoken || !voicesLoaded) return;
    const timer = setTimeout(() => {
      speakText(question?.question);
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  // ── Timer countdown ──
  useEffect(() => {
    if (timeLeft <= 0 || !timerActive) return;
    const t = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft, timerActive]);

  // ── Process Submission Response ──
  const processResponse = async (res) => {
    if (!res) {
      setLoading(false);
      setTimerActive(true);
      setSubmitError("Could not submit your answer. Please try again.");
      return;
    }

    if (res.completed) {
      setFeedback({ feedback: "Interview complete! Generating your detailed report..." });
      await new Promise((r) => setTimeout(r, 400));
      await speakText("Great job! Your interview is complete. Preparing your report now.");
      setLoading(false);
      navigate(`/interview/${interviewData.interviewId}/report`);
      return;
    }

    setFeedback(res.feedback);
    await new Promise((r) => setTimeout(r, 400));
    await speakText(
      res.feedback?.feedback || "Noted your answer. Let's move to the next question."
    );

    setLoading(false);
    setQuestion(res.question);
    setCurrentIndex(res.currentQuestion);
    setTimeLeft(res.question?.timer || 60);
    setTimerActive(true);
    setAnswer("");
    setInterimText("");
    setFeedback(null);
  };

  // ── Auto-submit when timer hits 0 ──
  useEffect(() => {
    if (timeLeft !== 0 || loading) return;
    const autoSubmit = async () => {
      setTimerActive(false);
      stopRecognition(false);
      await speakText("Time is up. Submitting your answer now.");
      const combined = [answer.trim(), interimText.trim()].filter(Boolean).join(" ");
      const finalAnswer = combined || "No answer provided. Time over.";

      setLoading(true);
      setSubmitError("");
      const res = await submitAnswer({
        interviewId: interviewData.interviewId,
        answer: finalAnswer,
      });
      await processResponse(res);
    };
    autoSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  // ── Manual Submit ──
  const submit = async () => {
    const combinedAnswer = [answer.trim(), interimText.trim()].filter(Boolean).join(" ");
    if (!combinedAnswer || loading) return;

    setSubmitError("");
    setTimerActive(false);
    stopRecognition(false);
    setLoading(true);

    const res = await submitAnswer({
      interviewId: interviewData.interviewId,
      answer: combinedAnswer,
    });
    await processResponse(res);
  };

  // ── Code Editor → Append to Answer ──
  const handleCodeSubmit = (code) => {
    setAnswer((prev) => {
      const separator = prev.trim() ? "\n\n--- Code ---\n" : "--- Code ---\n";
      return prev + separator + code;
    });
    setCodeOpen(false);
  };

  // ── Cleanup on unmount ──
  useEffect(() => {
    return () => {
      unmountedRef.current = true;
      stopRecognition(false);
      stopAudioMonitor();
      window.speechSynthesis?.cancel();
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [stopAudioMonitor, stopRecognition]);

  const combinedWordCount = [answer.trim(), interimText.trim()]
    .filter(Boolean)
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#07080D] text-white flex flex-col justify-center p-2.5 sm:p-5">
      {/* Code Editor Popup */}
      <CodeEditorPanel
        open={codeOpen}
        onClose={() => setCodeOpen(false)}
        onSubmitCode={handleCodeSubmit}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mx-auto w-full max-w-6xl rounded-3xl bg-[#0D1018] border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden"
      >
        {/* ── TOP STUDIO BAR ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/8 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-bold tracking-tight text-white">
                FirstHire.AI Studio
              </span>
            </div>
            {interviewData.role && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-white/6 border border-white/10 px-2.5 py-0.5 text-[11px] text-white/70">
                {interviewData.type === "hr" ? "HR" : "Technical"} · {interviewData.role}
              </span>
            )}
            {interviewData.isLocalFallback && (
              <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[10px] font-medium text-amber-200">
                Offline Mock Mode
              </span>
            )}
          </div>

          {/* Center Progress */}
          <div className="flex items-center gap-3 flex-1 max-w-xs">
            <span className="text-[11px] font-medium text-white/50 whitespace-nowrap">
              Q {currentIndex + 1} / {interviewData.totalQuestions}
            </span>
            <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Right Timer */}
          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${difficultyClass}`}
            >
              {question?.difficulty || "Medium"}
            </span>
            <Timer timeLeft={timeLeft} totalTime={question?.timer || 60} />
          </div>
        </div>

        {/* ── MAIN WORKSPACE ── */}
        <div className="grid lg:grid-cols-[360px_1fr]">
          {/* ── LEFT STAGE: AI + Candidate + Voice Controls ── */}
          <div className="flex flex-col gap-3.5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-white/8 bg-[#0A0C12]">
            {/* AI Interviewer Card */}
            <div
              className={`relative rounded-2xl overflow-hidden bg-black aspect-video border transition-all duration-300 ${
                isAIPlaying
                  ? "border-violet-400/60 shadow-[0_0_28px_rgba(139,92,246,0.28)]"
                  : "border-white/10"
              }`}
            >
              <video
                ref={aiVideoRef}
                src={videoSource}
                muted
                playsInline
                preload="auto"
                loop
                className="w-full h-full object-cover"
              />

              {/* Top Overlay Controls */}
              <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10px] font-medium text-white/85">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isAIPlaying
                        ? "bg-violet-400 animate-ping"
                        : isListening
                        ? "bg-emerald-400 animate-pulse"
                        : "bg-white/40"
                    }`}
                  />
                  {isAIPlaying
                    ? "AI Speaking"
                    : isListening
                    ? "AI Listening"
                    : "AI Interviewer"}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleVoiceGenderToggle}
                    title="Switch AI interviewer voice"
                    className="rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/10 px-2 py-1 text-[10px] text-white/80 transition capitalize"
                  >
                    {voiceGender}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(question?.question)}
                    title="Replay question audio"
                    className="w-6 h-6 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/80 transition"
                  >
                    <FiVolume2 size={11} />
                  </button>
                </div>
              </div>

              {/* AI Waveform Pill */}
              {isAIPlaying && (
                <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 bg-black/70 backdrop-blur-md border border-white/10 rounded-full px-2.5 py-1">
                  <div className="flex gap-0.5 items-end h-3">
                    {[1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        className="w-0.5 bg-violet-400 rounded-full"
                        animate={{ height: ["4px", "12px", "4px"] }}
                        transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.12 }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-white/85">Speaking…</span>
                </div>
              )}
            </div>

            {/* Live AI Captions */}
            <AnimatePresence mode="wait">
              {subtitle ? (
                <motion.div
                  key="sub"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl bg-violet-500/10 border border-violet-400/20 px-3 py-2"
                >
                  <p className="text-[11px] text-violet-100/85 leading-relaxed text-center line-clamp-3">
                    {subtitle}
                  </p>
                </motion.div>
              ) : (
                <div className="rounded-xl bg-white/[0.03] border border-white/6 px-3 py-2 text-center">
                  <p className="text-[11px] text-white/40">
                    {isListening
                      ? sttMode === "cloud"
                        ? "Cloud Voice active (Brave/Universal) — speak clearly, pauses auto-transcribe."
                        : "Mic is live — speak clearly, your words appear automatically."
                      : micOn && isAIPlaying
                      ? "Mic paused while AI speaks…"
                      : "Mic muted — unmute or type your answer."}
                  </p>
                </div>
              )}
            </AnimatePresence>

            {/* Candidate Camera / Avatar Card */}
            <div
              className={`relative rounded-2xl overflow-hidden bg-[#131620] border aspect-video flex items-center justify-center transition-all ${
                isListening && micLevel > 10
                  ? "border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.18)]"
                  : "border-white/10"
              }`}
            >
              {cameraOn ? (
                <>
                  <video
                    ref={userVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  <div className="absolute top-2.5 left-2.5 bg-black/65 backdrop-blur-md rounded-full px-2.5 py-0.5 border border-white/10">
                    <span className="text-[10px] text-white/80">You</span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-white/15 to-white/5 border border-white/15 flex items-center justify-center">
                    <span className="text-xl font-bold text-white">{userInitial}</span>
                  </div>
                  <span className="text-xs text-white/50">{userName.split(" ")[0]}</span>
                </div>
              )}

              {/* Live Voice Input Level Bars */}
              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 px-2.5 py-1">
                {micOn && !isAIPlaying ? (
                  <>
                    {[0.3, 0.55, 0.8, 0.55, 0.3].map((mult, idx) => {
                      const h = Math.max(3, Math.round((micLevel / 100) * 14 * mult + 3));
                      return (
                        <span
                          key={idx}
                          className="w-0.5 rounded-full bg-emerald-400 transition-all duration-75"
                          style={{ height: `${h}px` }}
                        />
                      );
                    })}
                    <span className="ml-1 text-[9px] text-emerald-300 font-medium">LIVE</span>
                  </>
                ) : (
                  <span className="text-[9px] text-white/45">
                    {isAIPlaying ? "PAUSED" : "MUTED"}
                  </span>
                )}
              </div>
            </div>

            {/* Control Dock */}
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-center gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleMic}
                  disabled={!speechSupported}
                  title={micOn ? "Mute microphone" : "Unmute microphone"}
                  className={`h-10 px-3.5 rounded-xl flex items-center gap-2 border text-xs font-medium transition-all disabled:opacity-40 ${
                    micOn && !isAIPlaying
                      ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                      : micOn && isAIPlaying
                      ? "bg-amber-500/15 border-amber-400/30 text-amber-300"
                      : "bg-rose-500/15 border-rose-500/35 text-rose-300"
                  }`}
                >
                  {micOn ? <FiMic size={14} /> : <FiMicOff size={14} />}
                  <span>{micOn ? (isAIPlaying ? "Paused" : "Mic On") : "Muted"}</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleCamera}
                  title={cameraOn ? "Turn off camera" : "Turn on camera"}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                    cameraOn
                      ? "bg-white/15 border-white/25 text-white"
                      : "bg-white/5 border-white/10 text-white/50 hover:text-white"
                  }`}
                >
                  {cameraOn ? <FiCamera size={15} /> : <FiCameraOff size={15} />}
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCodeOpen(true)}
                  title="Open code editor"
                  className="h-10 px-3 rounded-xl flex items-center gap-1.5 border bg-white/5 border-white/10 text-white/70 hover:text-white hover:border-white/25 text-xs transition-all"
                >
                  <FiCode size={14} />
                  <span>Code</span>
                </motion.button>
              </div>

              {/* Speech Mode + Accent + Manual Restart */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-white/45">
                <div className="flex items-center gap-1.5">
                  <FiSliders size={10} />
                  {["en-IN", "en-US"].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => handleLanguageChange(lang)}
                      className={`px-1.5 py-0.5 rounded border transition ${
                        speechLang === lang
                          ? "bg-white/15 border-white/25 text-white"
                          : "border-transparent text-white/45 hover:text-white/80"
                      }`}
                    >
                      {lang === "en-IN" ? "IN" : "US"}
                    </button>
                  ))}
                  {hasSpeechRecognitionApi() && hasMediaRecorderApi() && (
                    <button
                      type="button"
                      onClick={handleSttModeToggle}
                      title="Switch between Cloud Whisper (works in Brave/Firefox) and Browser STT"
                      className={`ml-1 px-1.5 py-0.5 rounded border transition ${
                        sttMode === "cloud"
                          ? "bg-violet-500/20 border-violet-400/35 text-violet-200"
                          : "bg-white/10 border-white/15 text-white/70"
                      }`}
                    >
                      {sttMode === "cloud" ? "Cloud STT" : "Browser STT"}
                    </button>
                  )}
                </div>

                {micOn && speechSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      stopRecognition(false);
                      setTimeout(() => startRecognition(), 180);
                    }}
                    className="flex items-center gap-1 text-white/55 hover:text-white transition"
                    title="Restart speech recognition"
                  >
                    <FiRefreshCw size={10} />
                    <span>Reconnect Mic</span>
                  </button>
                )}
              </div>

              {speechError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  <FiAlertTriangle size={13} className="shrink-0 mt-0.5" />
                  <span>{speechError}</span>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT STAGE: Question + Live Transcript + Answer ── */}
          <div className="flex flex-col p-4 sm:p-6">
            {/* Question Card */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              key={question?.question}
              className="relative overflow-hidden rounded-2xl bg-[#141824] border border-white/10 p-4 sm:p-5 mb-4"
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-white text-black flex items-center justify-center shrink-0">
                    <FiMessageSquare size={13} />
                  </div>
                  <span className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                    Question {currentIndex + 1}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(question?.question)}
                  className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/70 hover:text-white hover:border-white/25 transition"
                >
                  <FiVolume2 size={12} />
                  <span>Read Aloud</span>
                </button>
              </div>
              <p className="text-white text-sm sm:text-base leading-7 font-medium">
                {question?.question}
              </p>
            </motion.div>

            {/* Answer Header + Live Status */}
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-white/75">Your Answer</label>
                {isListening && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 px-2 py-0.5 text-[10px] text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    {sttMode === "cloud"
                      ? isTranscribing
                        ? "Transcribing…"
                        : `Cloud Mic (${speechLang})`
                      : `Listening (${speechLang})`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-white/40">{combinedWordCount} words</span>
                {answer && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnswer("");
                      setInterimText("");
                    }}
                    className="flex items-center gap-1 text-[11px] text-white/45 hover:text-rose-400 transition"
                  >
                    <FiTrash2 size={11} />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Speech Preview */}
            {interimText && (
              <div className="mb-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
                <FiMic size={12} className="shrink-0 animate-pulse" />
                <span className="italic truncate">Hearing: &ldquo;{interimText}&rdquo;</span>
              </div>
            )}

            {/* Answer Textarea */}
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={7}
              placeholder={
                micOn
                  ? "Speak into your microphone (your speech will type here automatically) or type directly..."
                  : "Type your answer here..."
              }
              className="flex-1 min-h-[170px] w-full rounded-2xl bg-[#131620] border border-white/10 p-4 text-sm text-white leading-relaxed outline-none resize-none focus:border-violet-400/50 transition placeholder-white/25"
            />

            {submitError && (
              <div className="mt-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {submitError}
              </div>
            )}

            {/* Feedback Panel */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 max-h-36 overflow-y-auto"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-emerald-300 mb-1.5">
                    <FiCheckCircle size={12} />
                    <span>AI Feedback</span>
                  </div>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                    {feedback.feedback}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom Submit Bar */}
            <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/8">
              <div className="hidden sm:flex items-center gap-2 text-xs text-white/40">
                <FiClock size={12} />
                <span>
                  Press{" "}
                  <kbd className="mx-1 rounded bg-white/10 px-1.5 py-0.5 text-white text-[10px]">
                    Ctrl+Enter
                  </kbd>
                  to submit
                </span>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading || (!answer.trim() && !interimText.trim())}
                onClick={submit}
                className="ml-auto h-10 min-w-[165px] justify-center px-5 rounded-xl bg-white text-black text-sm font-semibold flex items-center gap-2 disabled:opacity-40 hover:bg-white/90 transition shadow-sm"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                    Evaluating…
                  </>
                ) : (
                  <>
                    Submit Answer <FiArrowRight size={15} />
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default Step2Interview;
