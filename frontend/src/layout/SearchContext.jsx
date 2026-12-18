import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'

const SearchContext = createContext({ query: '', setQuery: () => {} })

// The top-bar search is client-side only: pages filter the tasks they already loaded.
export function SearchProvider({ children }) {
  const [query, setQuery] = useState('')
  const { pathname } = useLocation()
  useEffect(() => setQuery(''), [pathname])
  const value = useMemo(() => ({ query, setQuery }), [query])
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>
}

export const useSearch = () => useContext(SearchContext)
