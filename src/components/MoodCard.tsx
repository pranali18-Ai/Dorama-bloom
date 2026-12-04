import React from 'react';
import {
  BookOpen,
  Briefcase,
  CloudRain,
  Crown,
  Flame,
  Gem,
  Heart,
  Leaf,
  Moon,
  Ribbon,
  ScrollText,
  Sun,
} from 'lucide-react';
import { MoodDefinition } from '../types/drama';

interface MoodCardProps {
  mood: MoodDefinition;
  count: number;
  active?: boolean;
  compact?: boolean;
  onSelect: (moodId: MoodDefinition['id']) => void;
}

const TONE_STYLES: Record<MoodDefinition['tone'], { bg: string; iconBg: string; border: string }> = {
  blush: {
    bg: 'bg-[#FDF1F5] hover:bg-[#F9E4EC]',
    iconBg: 'bg-white text-[#9E486E]',
    border: 'border-[#E8A6BF]/50',
  },
  lavender: {
    bg: 'bg-[#F3EEFA] hover:bg-[#E9E1F5]',
    iconBg: 'bg-white text-[#6B578C]',
    border: 'border-[#D5C6EC]/60',
  },
  cream: {
    bg: 'bg-white hover:bg-[#FFF4EE]',
    iconBg: 'bg-[#F7E1EA] text-[#9E486E]',
    border: 'border-[#E8A6BF]/40',
  },
  rose: {
    bg: 'bg-[#FBEBF1] hover:bg-[#F5DCE6]',
    iconBg: 'bg-white text-[#9E486E]',
    border: 'border-[#C66F95]/45',
  },
};

function MoodIcon({ motif }: { motif: MoodDefinition['motif'] }) {
  const cls = 'w-4 h-4';
  switch (motif) {
    case 'heart':
      return <Heart className={cls} />;
    case 'spark':
      return <Flame className={cls} />;
    case 'moon':
      return <Moon className={cls} />;
    case 'leaf':
      return <Leaf className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'briefcase':
      return <Briefcase className={cls} />;
    case 'gem':
      return <Gem className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'sun':
      return <Sun className={cls} />;
    case 'cloud':
      return <CloudRain className={cls} />;
    case 'scroll':
      return <ScrollText className={cls} />;
    case 'ribbon':
      return <Ribbon className={cls} />;
  }
}

export function MoodCard({ mood, count, active = false, compact = false, onSelect }: MoodCardProps) {
  const tone = TONE_STYLES[mood.tone];

  return (
    <button
      type="button"
      onClick={() => onSelect(mood.id)}
      aria-pressed={active}
      className={`group w-full text-left rounded-2xl border transition-all duration-150 cursor-pointer flex flex-col justify-between ${
        compact ? 'p-3.5 min-h-[108px]' : 'p-4 min-h-[126px]'
      } ${
        active
          ? 'bg-[#9E486E] text-white border-[#9E486E] shadow-md'
          : `${tone.bg} ${tone.border} text-[#493C43] bloom-shadow hover:-translate-y-0.5`
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          aria-hidden="true"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
            active ? 'bg-white/20 text-white' : tone.iconBg
          }`}
        >
          <MoodIcon motif={mood.motif} />
        </span>
        <span
          className={`text-xs font-medium tabular-nums ${
            active ? 'text-white/85' : 'text-[#76656E]'
          }`}
        >
          {count} {count === 1 ? 'title' : 'titles'}
        </span>
      </div>

      <div className="mt-3">
        <h3
          className={`font-display text-base font-semibold leading-snug ${
            active ? 'text-white' : 'text-[#493C43]'
          }`}
        >
          {mood.label}
        </h3>
        <p
          className={`mt-1 text-xs leading-relaxed line-clamp-2 ${
            active ? 'text-white/85' : 'text-[#76656E]'
          }`}
        >
          {mood.subtitle}
        </p>
      </div>
    </button>
  );
}
