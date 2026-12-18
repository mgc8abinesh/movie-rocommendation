import { Star } from 'lucide-react';
import { useState } from 'react';

interface StarRatingProps {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function StarRating({
  value,
  onChange,
  disabled = false,
  size = 'md',
}: StarRatingProps) {
  const [hovered, setHovered] = useState<number>(0);
  const display = hovered || value;
  const iconCls = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => setHovered(0)}
      role="radiogroup"
      aria-label="Rate this movie from 1 to 5 stars"
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= display;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onMouseEnter={() => setHovered(star)}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            aria-checked={value === star}
            role="radio"
            className="p-1 rounded transition-transform duration-150 hover:scale-110 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          >
            <Star
              className={`${iconCls} transition-colors ${
                active ? 'text-[#E50914] fill-[#E50914]' : 'text-zinc-600'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
