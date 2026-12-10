// Web Worker: renderar mastringen utan att gränssnittet hackar. Meddelanden:
//   in:  { id, channels: Float32Array[], fs, params, bypass, driveOnly }
//   ut:  { id, progress } … sedan { id, result } eller { id, error }
import { renderMaster, previewChannels } from './render.js';
import { profileFromChannels, stereoInfo } from '../analysis.js';

self.onmessage = (e) => {
  const { id, channels, fs, params, bypass, driveOnly, preview, drive } = e.data;
  try {
    if (preview) { const q = previewChannels({ channels, fs }, params, drive); self.postMessage({ id, result: { profile: profileFromChannels(q.channels, fs) } }); return; }
    let last = 0;
    const r = renderMaster({ channels, fs }, params, {
      bypass,
      onProgress: (x) => { if (x - last >= 0.02 || x === 1) { last = x; self.postMessage({ id, progress: x }); } },
    });
    // Bara nivån (drive) behövs, t.ex. för att hålla lyssningsnivån lika: inget spektrum och ingen ljudfil tillbaka
    if (driveOnly) { self.postMessage({ id, result: { drive: r.drive, metrics: r.metrics } }); return; }
    const result = {
      ...r,
      profile: profileFromChannels(r.channels, fs),
      originalProfile: profileFromChannels(channels.length === 1 ? [channels[0], channels[0]] : channels, fs),
      stereo: stereoInfo(r.channels, fs),
      originalStereo: stereoInfo(channels.length === 1 ? [channels[0], channels[0]] : channels, fs),
    };
    self.postMessage({ id, result }, r.channels.map((c) => c.buffer));
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
