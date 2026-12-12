import { Link } from '@tanstack/react-router'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'

export function Wordmark({ size = 'md', to = '/' }: { size?: 'sm' | 'md' | 'lg'; to?: string }) {
  const cls = size === 'lg' ? 'text-5xl sm:text-7xl md:text-8xl' : size === 'sm' ? 'text-lg' : 'text-xl sm:text-2xl'
  return (
    <Link to={to} className={`wordmark ${cls} whitespace-nowrap text-ink`} aria-label="AYO'S WEARS home">
      AYO&rsquo;S <span className="text-accent">WEARS</span>
    </Link>
  )
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const next = theme === 'dark' ? 'white' : 'dark navy'
  return (
    <button type="button" onClick={toggle} className={`icon-btn ${className}`} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
