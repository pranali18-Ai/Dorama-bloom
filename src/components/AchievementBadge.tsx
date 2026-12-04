import React from 'react';
import {
  CheckCircle2,
  Coffee,
  Crown,
  Flower2,
  Gem,
  Globe2,
  Heart,
  Lock,
  Moon,
  Star,
} from 'lucide-react';
import { AchievementBadge as AchievementBadgeType } from '../types/drama';

interface AchievementBadgeProps {
  badge: AchievementBadgeType;
}

function BadgeIcon({ icon }: { icon: AchievementBadgeType['icon'] }) {
  const cls = 'w-5 h-5';
  switch (icon) {
    case 'bloom':
      return <Flower2 className={cls} />;
    case 'globe':
      return <Globe2 className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'moon':
      return <Moon className={cls} />;
    case 'gem':
      return <Gem className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'star':
      return <Star className={cls} />;
    case 'tea':
      return <Coffee className={cls} />;
  }
}

export function AchievementBadge({ badge }: AchievementBadgeProps) {
  return (
    <div
      className={`rounded-2xl p-4 border transition-all duration-150 ${
        badge.unlocked
          ? 'bg-white border-[#E8A6BF]/50 bloom-shadow'
          : 'bg-[#FFF9F6] border-[#E9E1F5] opacity-80'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            badge.unlocked
              ? 'bg-[#F7E1EA] text-[#9E486E]'
              : 'bg-[#E9E1F5]/75 text-[#76656E]'
          }`}
        >
          <BadgeIcon icon={badge.icon} />
        </div>
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
            badge.unlocked ? 'text-[#9E486E]' : 'text-[#76656E]'
          }`}
        >
          {badge.unlocked ? (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {badge.progressLabel}
        </span>
      </div>

      <h3 className="mt-3 font-display text-base font-semibold text-[#493C43]">
        {badge.title}
      </h3>
      <p className="mt-1 text-xs text-[#76656E] leading-relaxed">{badge.description}</p>
    </div>
  );
}
