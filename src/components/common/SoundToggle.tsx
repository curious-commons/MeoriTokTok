'use client';

import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { sounds } from '@/lib/sounds';

export const SoundToggle: React.FC = () => {
  const [enabled, setEnabled] = useState(sounds.enabled);

  const toggleSound = () => {
    sounds.enabled = !enabled;
    setEnabled(sounds.enabled);
    if (sounds.enabled) {
      sounds.tick();
    }
  };

  return (
    <button
      onClick={toggleSound}
      title={enabled ? '소리 끄기' : '소리 켜기'}
      className="p-2.5 rounded-full bg-white/80 hover:bg-white shadow-md border border-slate-200 transition-all hover:scale-105 active:scale-95 text-slate-700"
    >
      {enabled ? <Volume2 className="w-5 h-5 text-indigo-600" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
    </button>
  );
};

