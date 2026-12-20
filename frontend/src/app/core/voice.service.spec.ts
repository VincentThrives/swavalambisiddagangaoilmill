import { TestBed } from '@angular/core/testing';
import { clearStorage } from '../../testing/fixtures';
import { VoiceService } from './voice.service';

describe('VoiceService', () => {
  const w = window as any;
  const real = [w.SpeechRecognition, w.webkitSpeechRecognition];
  let recs: any[], voice: VoiceService, log: string[];
  const hear = (r: any, ...parts: string[]) => r.onresult({ results: parts.map(p => [{ transcript: p }]) });
  const listen = (lang: 'en' | 'kn' = 'en') => voice.listen(lang, t => log.push('said ' + t), p => log.push('problem ' + p));

  beforeEach(() => {
    clearStorage();
    recs = []; log = [];
    w.SpeechRecognition = undefined;
    w.webkitSpeechRecognition = class {
      onend: any;
      constructor() { recs.push(this); }
      start() { /* real ones ask for the mic here */ }
      stop() { this.onend(); }
      abort() { this.onend(); }
    };
    voice = TestBed.inject(VoiceService);
  });
  afterEach(() => { [w.SpeechRecognition, w.webkitSpeechRecognition] = real; clearStorage(); });

  it('listens in Indian English or Kannada and hands over the words once', () => {
    listen('kn');
    expect(recs[0].lang).toBe('kn-IN');
    expect(voice.listening()).toBeTrue();
    hear(recs[0], 'ಕಡಲೆಕಾಯಿ', 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ');
    expect(voice.heard()).toBe('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
    voice.finish();
    expect(log).toEqual(['said ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ']);
    expect(voice.listening()).toBeFalse();
    listen();
    expect(recs[1].lang).toBe('en-IN');
    voice.cancel();
  });

  it('ends by itself after a pause', () => {
    jasmine.clock().install();
    try {
      listen();
      hear(recs[0], 'groundnut');
      jasmine.clock().tick(1500);
      hear(recs[0], 'groundnut price');
      jasmine.clock().tick(1500);
      expect(log).toEqual([]);
      jasmine.clock().tick(1000);
      expect(log).toEqual(['said groundnut price']);
    } finally { jasmine.clock().uninstall(); }
  });

  it('tells why nothing was heard', () => {
    for (const [error, why] of [['not-allowed', 'blocked'], ['language-not-supported', 'language'], ['audio-capture', 'noMic'], ['network', 'failed'], ['no-speech', 'silent']]) {
      log = [];
      listen();
      recs.at(-1).onerror({ error });
      recs.at(-1).onend();
      expect(log).toEqual(['problem ' + why]);
    }
  });

  it('cancel forgets what was said', () => {
    listen();
    hear(recs[0], 'never mind');
    voice.cancel();
    expect(log).toEqual([]);
    expect(voice.listening()).toBeFalse();
  });

  it('a browser without listening says so', () => {
    w.webkitSpeechRecognition = undefined;
    expect(voice.canListen()).toBeFalse();
    listen();
    expect(log).toEqual(['problem failed']);
  });

  it('a mic that cannot start does not stay on', () => {
    w.webkitSpeechRecognition = class { start() { throw new Error('busy'); } abort() { /* nothing to stop */ } };
    listen();
    expect(log).toEqual(['problem failed']);
    expect(voice.listening()).toBeFalse();
  });

  it('speaks only with a voice for the language', () => {
    const say = spyOn(speechSynthesis, 'speak');
    const voices = spyOn(speechSynthesis, 'getVoices').and.returnValue([{ lang: 'en-US' }] as SpeechSynthesisVoice[]);
    expect(voice.speak('ನಮಸ್ಕಾರ', 'kn')).toBeFalse();
    expect(say).not.toHaveBeenCalled();
    voices.and.returnValue([]); // some phones speak without listing their voices
    expect(voice.speak('ನಮಸ್ಕಾರ', 'kn')).toBeTrue();
    const u = say.calls.mostRecent().args[0];
    expect(u.lang).toBe('kn-IN');
    expect(voice.speaking()).toBeTrue();
    u.onend!({} as SpeechSynthesisEvent);
    expect(voice.speaking()).toBeFalse();
  });

  it('remembers that spoken answers were turned off', () => {
    expect(voice.aloud()).toBeTrue();
    voice.setAloud(false);
    expect(TestBed.resetTestingModule().inject(VoiceService).aloud()).toBeFalse();
    voice.setAloud(true);
    expect(localStorage.getItem('sso-voice-off')).toBeNull();
  });
});
