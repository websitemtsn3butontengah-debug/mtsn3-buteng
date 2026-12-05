import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  caption?: string;
}

export function ResilientImage({ src, alt, className = '', caption }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-stone-100 border border-stone-200 text-stone-500 p-6 ${className}`}
      >
        <BookOpen className="w-8 h-8 mb-2 text-stone-400" />
        <span className="text-xs font-medium text-center max-w-xs">{caption || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
