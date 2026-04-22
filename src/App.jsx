import { useState } from 'react'
import './App.css'

async function getApiError(response, fallbackMessage) {
  try {
    const data = await response.json()
    const apiMessage = data?.error?.message

    if (apiMessage?.includes('referer')) {
      return `YouTube blocked this request for ${window.location.origin}. Add that URL to the key's website restrictions in Google Cloud.`
    }

    return apiMessage || fallbackMessage
  } catch {
    return fallbackMessage
  }
}

function App() {
  const [query, setQuery] = useState('')
  const [movies, setMovies] = useState([])
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(false)
  const [selectedMovie, setSelectedMovie] = useState(null)
  const [trailerUrl, setTrailerUrl] = useState('')
  const [trailerError, setTrailerError] = useState('')
  const [loadingTrailerId, setLoadingTrailerId] = useState('')

  const omdbApiKey = import.meta.env.VITE_OMDB_API_KEY
  const youtubeApiKey = import.meta.env.VITE_YOUTUBE_API_KEY
  const isConfigured = Boolean(omdbApiKey && youtubeApiKey)

  const handleSearch = async (event) => {
    event.preventDefault()

    const trimmedQuery = query.trim()

    if (!trimmedQuery) {
      setSearchError('Enter a movie title to start searching.')
      setMovies([])
      return
    }

    if (!omdbApiKey) {
      setSearchError('Add VITE_OMDB_API_KEY to run searches.')
      setMovies([])
      return
    }

    setSearching(true)
    setSearchError('')
    setTrailerError('')

    try {
      const params = new URLSearchParams({
        s: trimmedQuery,
        apikey: omdbApiKey,
      })
      const response = await fetch(`https://www.omdbapi.com/?${params.toString()}`)

      if (!response.ok) {
        throw new Error('Unable to reach OMDb right now.')
      }

      const data = await response.json()

      if (data.Response === 'True') {
        setMovies(data.Search)
        setSelectedMovie(null)
        setTrailerUrl('')
      } else {
        setMovies([])
        setSelectedMovie(null)
        setTrailerUrl('')
        setSearchError(data.Error || 'No movies matched that search.')
      }
    } catch (error) {
      setMovies([])
      setSelectedMovie(null)
      setTrailerUrl('')
      setSearchError(error.message || 'Something went wrong while searching.')
    } finally {
      setSearching(false)
    }
  }

  const handleTrailerClick = async (movie) => {
    setSelectedMovie(movie)
    setTrailerUrl('')
    setTrailerError('')

    if (!youtubeApiKey) {
      setTrailerError('Add VITE_YOUTUBE_API_KEY to load trailers.')
      return
    }

    setLoadingTrailerId(movie.imdbID)

    try {
      const params = new URLSearchParams({
        part: 'snippet',
        maxResults: '1',
        type: 'video',
        videoEmbeddable: 'true',
        q: `${movie.Title} official trailer`,
        key: youtubeApiKey,
      })
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
      )

      if (!response.ok) {
        throw new Error(await getApiError(response, 'Unable to reach YouTube right now.'))
      }

      const data = await response.json()
      const videoId = data.items?.[0]?.id?.videoId

      if (!videoId) {
        throw new Error('No trailer was found for that movie.')
      }

      setTrailerUrl(`https://www.youtube.com/embed/${videoId}`)
    } catch (error) {
      setTrailerError(error.message || 'Trailer playback is unavailable.')
    } finally {
      setLoadingTrailerId('')
    }
  }

  const resultsLabel = movies.length === 1 ? '1 title found' : `${movies.length} titles found`

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <p className="eyebrow">OMDb + YouTube trailer search</p>
        <h1>Find a movie and play its trailer without leaving the page.</h1>
        <p className="hero-copy">
          Search OMDb for matching titles, then fetch the first embeddable trailer from
          YouTube Data API v3.
        </p>

        <form className="search-form" onSubmit={handleSearch}>
          <label className="search-label" htmlFor="movie-query">
            Search for a movie title
          </label>
          <div className="search-row">
            <input
              id="movie-query"
              className="search-input"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try Dune, Arrival, or Inception"
            />
            <button className="search-button" type="submit" disabled={searching}>
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>

        <div className="status-row">
          <span className={`config-pill ${isConfigured ? 'ready' : 'missing'}`}>
            {isConfigured ? 'API keys detected' : 'Missing API keys'}
          </span>
          {movies.length > 0 && <span className="results-pill">{resultsLabel}</span>}
        </div>

        {searchError && <p className="error-message">{searchError}</p>}

        {!isConfigured && (
          <div className="setup-card">
            <h2>Setup required</h2>
            <p>
              Add <strong>VITE_OMDB_API_KEY</strong> and <strong>VITE_YOUTUBE_API_KEY</strong>{' '}
              in a local <strong>.env</strong> file, then restart Vite.
            </p>
          </div>
        )}
      </section>

      <section className="content-grid">
        <div className="results-panel">
          <div className="section-heading">
            <p className="section-kicker">Search results</p>
            <h2>Pick a title to load its trailer</h2>
          </div>

          {movies.length === 0 ? (
            <div className="empty-state">
              <p>Search for a movie to populate the gallery.</p>
            </div>
          ) : (
            <div className="movie-grid">
              {movies.map((movie) => {
                const posterSrc = movie.Poster !== 'N/A' ? movie.Poster : ''
                const isLoadingTrailer = loadingTrailerId === movie.imdbID

                return (
                  <article className="movie-card" key={movie.imdbID}>
                    <div className="poster-frame">
                      {posterSrc ? (
                        <img src={posterSrc} alt={`${movie.Title} poster`} />
                      ) : (
                        <div className="poster-fallback">No poster available</div>
                      )}
                    </div>

                    <div className="movie-copy">
                      <p className="movie-meta">
                        {movie.Type} • {movie.Year}
                      </p>
                      <h3>{movie.Title}</h3>
                    </div>

                    <button
                      className="trailer-button"
                      type="button"
                      onClick={() => handleTrailerClick(movie)}
                      disabled={isLoadingTrailer}
                    >
                      {isLoadingTrailer ? 'Loading trailer...' : 'Watch trailer'}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </div>

        <aside className="trailer-panel">
          <div className="section-heading">
            <p className="section-kicker">Trailer player</p>
            <h2>{selectedMovie ? selectedMovie.Title : 'No movie selected yet'}</h2>
          </div>

          {trailerError && <p className="error-message">{trailerError}</p>}

          {trailerUrl ? (
            <div className="video-frame">
              <iframe
                src={trailerUrl}
                title={selectedMovie ? `${selectedMovie.Title} trailer` : 'Movie trailer'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="trailer-placeholder">
              <p>Select a movie card to fetch and embed its trailer here.</p>
            </div>
          )}

          {selectedMovie && !trailerUrl && !trailerError && loadingTrailerId && (
            <p className="loading-copy">Looking up the trailer for {selectedMovie.Title}...</p>
          )}
        </aside>
      </section>
    </main>
  )
}

export default App
