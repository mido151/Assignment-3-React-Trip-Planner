import { Profiler, useCallback, useEffect, useState } from 'react'
import { TripProvider } from './context/TripProvider.jsx'
import Header from './components/Header.jsx'
import Toolbar from './components/Toolbar.jsx'
import ItineraryBoard from './components/ItineraryBoard.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Toast from './components/Toast.jsx'
import { loadPrefs, savePrefs } from './services/storage.js'
import { readFiltersFromUrl, recordRender, writeFiltersToUrl } from './utils/helpers.js'

function getStartTheme() {
  const saved = loadPrefs().theme
  if (saved) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const [theme, setTheme] = useState(getStartTheme)
  const [currency, setCurrency] = useState(() => loadPrefs().currency ?? 'EGP')
  const [filters, setFilters] = useState(readFiltersFromUrl)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    return () => root.classList.remove('dark')
  }, [theme])

  useEffect(() => {
    savePrefs({ theme, currency })
  }, [theme, currency])

  useEffect(() => {
    writeFiltersToUrl(filters)
  }, [filters])

  useEffect(() => {
    const handlePopState = () => setFilters(readFiltersFromUrl())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [])

  const changeQuery = useCallback((query) => setFilters((current) => ({ ...current, query })), [])
  const changeTag = useCallback((tag) => setFilters((current) => ({ ...current, tag })), [])

  return (
    <TripProvider>
      <a
        href="#board"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-gold focus:px-4 focus:py-2 focus:text-navy-deep"
      >
        Skip to itinerary
      </a>
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        currency={currency}
        onCurrencyChange={setCurrency}
      />
      <Toolbar
        query={filters.query}
        tag={filters.tag}
        onQueryChange={changeQuery}
        onTagChange={changeTag}
      />
      <main id="board" className="px-4 pb-10 sm:px-6">
        <ErrorBoundary>
          <Profiler id="ItineraryBoard" onRender={recordRender}>
            <ItineraryBoard query={filters.query} tag={filters.tag} currency={currency} />
          </Profiler>
        </ErrorBoundary>
      </main>
      <footer className="border-t border-navy/15 px-6 py-4 text-sm text-muted dark:border-cream/15 dark:text-muted-dark">
        Smart Trip Planner · SW302 Assignment 3 · Mido Sherif
      </footer>
      <Toast />
    </TripProvider>
  )
}
