import { Injectable, NgZone, inject, signal } from '@angular/core';
import type { Lang } from './i18n.service';

/** Why listening stopped without any words. */
export type VoiceProblem = 'blocked' | 'language' | 'silent' | 'noMic' | 'failed';

interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}

const CODE: Record<Lang, string> = { en: 'en-IN', kn: 'kn-IN' };
const OFF = 'sso-voice-off';
/** Some phones never notice that the customer finished speaking; this long without a new word ends it. */
const PAUSE = 2200;

/**
 * Listening and speaking with what the customer's own browser and phone offer, so it costs nothing.
 * Not every phone can do both, least of all in Kannada: everything also works by typing.
 */
@Injectable({ providedIn: 'root' })
export class VoiceService {
  private zone = inject(NgZone);
  readonly listening = signal(false);
  /** The words so far, while the customer is still speaking. */
  readonly heard = signal('');
  readonly speaking = signal(false);
  /** The customer's choice: read answers aloud (only after a spoken question). */
  readonly aloud = signal(readChoice());
  private rec?: Recognition;

  canListen(): boolean { return !!recognition(); }

  listen(lang: Lang, done: (text: string) => void, problem: (p: VoiceProblem) => void) {
    const Rec = recognition();
    if (!Rec) return problem('failed');
    this.cancel();
    this.hush();
    const rec = this.rec = new Rec();
    rec.lang = CODE[lang];
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let why: VoiceProblem | null = null;
    let pause: ReturnType<typeof setTimeout> | undefined;
    const mine = (f: () => void) => this.zone.run(() => { if (this.rec === rec) f(); });

    rec.onresult = e => mine(() => {
      // Each newer result repeats the earlier words on Android, so only the last one counts.
      const last = e.results[e.results.length - 1]?.[0]?.transcript ?? '';
      if (last.trim()) this.heard.set(last.trim());
      clearTimeout(pause);
      pause = setTimeout(() => rec.stop(), PAUSE);
    });
    rec.onerror = e => mine(() => { why = PROBLEMS[e.error] ?? 'failed'; });
    rec.onend = () => {
      clearTimeout(pause);
      mine(() => {
        const text = this.heard();
        this.rec = undefined;
        this.listening.set(false);
        this.heard.set('');
        if (text) done(text); else problem(why ?? 'silent');
      });
    };
    this.heard.set('');
    this.listening.set(true);
    try { rec.start(); } catch { this.cancel(); problem('failed'); }
  }

  /** The customer tapped the mic again: use what was heard. */
  finish() { this.rec?.stop(); }

  /** Forget it, for example when the chat closes. */
  cancel() {
    const rec = this.rec;
    this.rec = undefined;
    this.listening.set(false);
    this.heard.set('');
    rec?.abort();
  }

  /** Reads the text aloud. False when this phone has no voice for the language: a wrong voice would be gibberish. */
  speak(text: string, lang: Lang): boolean {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    const voices = synth.getVoices();
    const voice = voices.find(v => v.lang.replace('_', '-') === CODE[lang]) ?? voices.find(v => v.lang.startsWith(lang));
    // Some phones list no voices at all and still speak, so only a list without this language rules it out.
    if (voices.length && !voice) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = CODE[lang];
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => this.zone.run(() => this.speaking.set(false));
    this.speaking.set(true);
    synth.speak(u);
    return true;
  }

  hush() {
    window.speechSynthesis?.cancel();
    this.speaking.set(false);
  }

  setAloud(on: boolean) {
    this.aloud.set(on);
    if (!on) this.hush();
    try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1'); } catch { /* private mode */ }
  }
}

const PROBLEMS: Record<string, VoiceProblem> = {
  'not-allowed': 'blocked', 'service-not-allowed': 'blocked', 'language-not-supported': 'language', 'no-speech': 'silent', 'audio-capture': 'noMic',
};

function recognition(): (new () => Recognition) | undefined {
  const w = window as unknown as Record<string, new () => Recognition>;
  return w['SpeechRecognition'] ?? w['webkitSpeechRecognition'];
}

function readChoice(): boolean {
  try { return !localStorage.getItem(OFF); } catch { return true; }
}
