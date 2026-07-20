import { Credits, Genre } from "./movie"

export interface TVShow {
  id: number
  name: string
  overview: string
  posterPath: string | null
  backdropPath: string | null
  firstAirDate: string
  voteAverage: number
  voteCount: number
  popularity: number
  genres: Genre[]
  credits?: Credits
  numberOfSeasons?: number
  numberOfEpisodes?: number
  logoPath?: string | null
  originalName?: string
  status?: string
  networks?: { name: string; logoPath: string | null }[]
  productionCountries?: { name: string }[]
  createdBy?: { id: number; name: string; profilePath: string | null }[]
  originCountry?: string[]
  lastAirDate?: string
  language?: string
  originalLanguage?: string
  lastEpisodeToAir?: Episode
  nextEpisodeToAir?: Episode
  videos?: import('./movie').VideoResponse
}

export interface Episode {
  id: number
  name: string
  overview: string
  voteAverage: number
  voteCount: number
  airDate: string
  episodeNumber: number
  seasonNumber: number
  stillPath: string | null
  runtime: number
}

export interface SeasonDetails {
  id: number
  name: string
  overview: string
  posterPath: string | null
  seasonNumber: number
  airDate: string
  episodes: Episode[]
}
