export const SUPPORTED_LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
];

export function startVoiceRecognition(
  lang: string,
  onTranscript: (text: string) => void,
  onError?: (err: string) => void
) {
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    onError?.("Voice input is not supported in this browser. Try Chrome.");
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = lang || "en-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: any) => {
    const transcript = event.results[0][0].transcript;
    onTranscript(transcript);
  };

  recognition.onerror = (event: any) => {
    onError?.(event.error || "Voice recognition error");
  };

  recognition.start();
  return recognition;
}
