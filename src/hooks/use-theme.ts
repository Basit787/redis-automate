'use client'

import { useSyncExternalStore } from 'react'
import { THEME_STORAGE_KEY, type Theme } from '@/lib/theme'

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })
  // Follow the OS setting until the user picks a theme here.
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const onSystemChange = (event: MediaQueryListEvent) => {
    if (localStorage.getItem(THEME_STORAGE_KEY)) return
    applyTheme(event.matches ? 'dark' : 'light')
  }
  media.addEventListener('change', onSystemChange)
  return () => {
    observer.disconnect()
    media.removeEventListener('change', onSystemChange)
  }
}

const applyTheme = (theme: Theme) => {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

const getSnapshot = (): Theme =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light'

const getServerSnapshot = (): Theme => 'light'

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setTheme = (next: Theme) => {
    applyTheme(next)
    localStorage.setItem(THEME_STORAGE_KEY, next)
  }

  return {
    theme,
    setTheme,
    toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
  }
}
