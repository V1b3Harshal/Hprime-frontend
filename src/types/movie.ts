export interface Cast {
  id: number
  name: string
  character: string
  profilePath: string | null
  order: number
}

export interface Crew {
  id: number
  name: string
  job: string
  department: string
  profilePath: string | null
}

export interface Credits {
  cast: Cast[]
  crew: Crew[]
}

export interface Genre {
  id: number
  name: string
}

export interface Video {
  id: string
  key: string
  name: string
  site: string
  size: number
  type: string
  official: boolean
}

export interface VideoResponse {
  results: Video[]
}

export interface Movie {
  id: number
  title: string
  type?: 'movie' | 'tv' | 'person'
  overview: string
  posterPath: string | null
  backdropPath: string | null
  releaseDate: string
  voteAverage: number
  voteCount: number
  popularity: number
  genres: Genre[]
  credits?: Credits
  runtime?: number
  originalTitle?: string
  status?: string
  budget?: number
  revenue?: number
  productionCountries?: { name: string }[]
  adult?: boolean
  language?: string
  originalLanguage?: string
  logoPath?: string | null
  videos?: VideoResponse
  completion_percentage?: number
}

export type MovieMetadata = Movie
