import { createStore, type Store, type Unsubscribe } from "../store";
import type { RealtimeVoiceProvider, STTProvider, TTSProvider } from "../providers";

export type VoiceStatus =
  "idle" | "connecting" | "listening" | "thinking" | "speaking" | "interrupted" | "error";

export interface VoiceEngineState {
  status: VoiceStatus;
  mode: "dictation" | "realtime" | null;
  transcript: string;
  interim: string;
  error: string | null;
  muted: boolean;
  available: { stt: boolean; tts: boolean; realtime: boolean };
}

export interface VoiceEngineOptions {
  stt?: STTProvider;
  tts?: TTSProvider;
  realtime?: RealtimeVoiceProvider;
  onTranscript?: (text: string) => void;
}

/** Voice state machine; providers are injected, the UI only reads state. */
export class VoiceEngine {
  private store: Store<VoiceEngineState>;
  private readonly options: VoiceEngineOptions;
  private sttHandle: { stop: () => void } | undefined;
  private realtimeHandle: Awaited<ReturnType<RealtimeVoiceProvider["connect"]>> | undefined;

  constructor(options: VoiceEngineOptions = {}) {
    this.options = options;
    this.store = createStore<VoiceEngineState>({
      status: "idle",
      mode: null,
      transcript: "",
      interim: "",
      error: null,
      muted: false,
      available: {
        stt: Boolean(options.stt),
        tts: Boolean(options.tts),
        realtime: Boolean(options.realtime),
      },
    });
  }

  getState = (): VoiceEngineState => this.store.getState();

  subscribe = (listener: (state: VoiceEngineState) => void): Unsubscribe =>
    this.store.subscribe(listener);

  private set = (patch: Partial<VoiceEngineState>): void => {
    this.store.setState((prev) => ({ ...prev, ...patch }));
  };

  startDictation = async (language?: string): Promise<void> => {
    const stt = this.options.stt;
    if (!stt) {
      this.set({ status: "error", error: "Speech-to-text is not configured." });
      return;
    }
    if (this.store.getState().status === "listening") return;
    this.set({ status: "connecting", mode: "dictation", error: null, interim: "" });
    try {
      this.sttHandle = await stt.start({
        language,
        onPartial: (text) => this.set({ status: "listening", interim: text }),
        onFinal: (text) => {
          const next = `${this.store.getState().transcript}${text}`;
          this.set({ transcript: next, interim: "", status: "listening" });
          this.options.onTranscript?.(next);
        },
        onError: (error) => this.set({ status: "error", error: error.message }),
      });
      this.set({ status: "listening" });
    } catch (error) {
      this.set({ status: "error", error: error instanceof Error ? error.message : String(error) });
    }
  };

  stopDictation = (): void => {
    this.sttHandle?.stop();
    this.sttHandle = undefined;
    this.set({ status: "idle", mode: null, interim: "" });
  };

  speak = async (text: string, voiceId?: string): Promise<void> => {
    const tts = this.options.tts;
    if (!tts) {
      this.set({ status: "error", error: "Text-to-speech is not configured." });
      return;
    }
    const controller = new AbortController();
    this.set({ status: "connecting", mode: "realtime", error: null });
    try {
      await tts.speak(text, { voiceId, signal: controller.signal });
      this.set({ status: "idle", mode: null });
    } catch (error) {
      if (controller.signal.aborted) {
        this.set({ status: "interrupted" });
        return;
      }
      this.set({ status: "error", error: error instanceof Error ? error.message : String(error) });
    }
  };

  startRealtime = async (): Promise<void> => {
    const realtime = this.options.realtime;
    if (!realtime) {
      this.set({ status: "error", error: "Realtime voice is not configured." });
      return;
    }
    this.set({ status: "connecting", mode: "realtime", error: null });
    try {
      this.realtimeHandle = await realtime.connect({
        onState: (state) => this.set({ status: state }),
        onTranscript: (role, text, final) => {
          if (role !== "assistant") return;
          this.set({ interim: final ? "" : text });
          if (final) {
            const next = `${this.store.getState().transcript}${text}`;
            this.set({ transcript: next });
            this.options.onTranscript?.(next);
          }
        },
        onError: (error) => this.set({ status: "error", error: error.message }),
      });
    } catch (error) {
      this.set({ status: "error", error: error instanceof Error ? error.message : String(error) });
    }
  };

  stop = (): void => {
    this.sttHandle?.stop();
    this.sttHandle = undefined;
    this.realtimeHandle?.close();
    this.realtimeHandle = undefined;
    this.set({ status: "idle", mode: null, interim: "" });
  };

  interrupt = (): void => {
    this.options.tts?.cancel();
    this.realtimeHandle?.interrupt();
    this.set({ status: "interrupted", interim: "" });
  };

  toggleMute = (): void => {
    this.set({ muted: !this.store.getState().muted });
  };

  resetTranscript = (): void => this.set({ transcript: "", interim: "" });

  reset = (): void => {
    this.stop();
    this.set({ status: "idle", mode: null, transcript: "", interim: "", error: null });
  };
}
