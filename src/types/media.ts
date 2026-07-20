import { TVShow } from './tv'
import { Movie } from './movie'

export type MediaItem = TVShow | Movie
export type MediaType = 'tv' | 'movie'

export interface UniversalMediaProps {
  media: MediaItem
  type: MediaType
}

export function isTVShow(media: MediaItem, type: MediaType): media is TVShow {
  return type === 'tv'
}

export function isMovie(media: MediaItem, type: MediaType): media is Movie {
  return type === 'movie'
}

export function getMediaTitle(media: MediaItem | undefined | null, type: MediaType): string {
  if (!media) return ''
  return type === 'tv' ? (media as TVShow).name : (media as Movie).title
}
