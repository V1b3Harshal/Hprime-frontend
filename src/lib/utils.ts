import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getTmdbImage(path: string, width: 'w92' | 'w154' | 'w500' | 'original' = 'w500') {
  if (!path) return '';
  // Use wsrv.nl for caching and resizing (free tier optimization)
  // Original: https://image.tmdb.org/t/p/w500/path.jpg
  // Proxy: https://wsrv.nl/?url=image.tmdb.org/t/p/w500/path.jpg
  return `https://wsrv.nl/?url=image.tmdb.org/t/p/${width}${path}`;
}
