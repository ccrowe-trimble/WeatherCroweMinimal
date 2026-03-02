import { useEffect, useMemo, useState } from 'react'
import './App.css'
import DemoAdmin from './pages/admin/DemoAdmin'
import BlogHome from './pages/blog/BlogHome'
import BlogPost from './pages/blog/BlogPost'
import Contact from './pages/contact/Contact'
import { useWeatherStore } from './store/useWeatherStore'
import { WeatherDashboard } from './components/weather/WeatherDashboard'

function App() {
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'open' | 'closed'>('connecting')
  const [path, setPath] = useState<string>(window.location.pathname)

  // Interval to clear expired CSS highlights without React renders
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const elements = document.querySelectorAll('.changed[data-expires]');
      elements.forEach(el => {
        const expiresAttr = el.getAttribute('data-expires');
        if (expiresAttr) {
          const expiresDate = new Date(expiresAttr);
          if (now >= expiresDate) {
            el.classList.remove('changed');
            el.removeAttribute('data-expires');
          }
        }
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (path !== '/') return
    const eventSource = new EventSource('/api/sse/weather')

    eventSource.onopen = () => setConnectionStatus('open')
    eventSource.onmessage = (event) => {
      const data = event.data ?? '{}'
      try {
        const parsed = JSON.parse(data);
        if (data.includes("TimeOfDay")) {
          useWeatherStore.getState().updateMinuteData(parsed);
        } else {
          useWeatherStore.getState().updateLiveData(parsed);
        }
      } catch (err) {
        console.error("Failed to parse SSE JSON", err);
      }
    }
    eventSource.onerror = () => {
      setConnectionStatus('closed')
      eventSource.close()
    }

    return () => {
      setConnectionStatus('closed')
      eventSource.close()
    }
  }, [path])

  const handleNavigate = (next: string) => {
    if (next === window.location.pathname) return
    window.history.pushState({}, '', next)
    setPath(next)
  }

  const route = useMemo(() => {
    if (path === '/blog') return { view: 'blog-home' as const }
    if (path === '/contact') return { view: 'contact' as const }
    if (path.startsWith('/blog/')) {
      const slug = path.replace('/blog/', '').trim()
      return { view: 'blog-post' as const, slug }
    }
    return { view: 'home' as const }
  }, [path])

  return (
    <div className="site-shell">
      <header className="top-nav">
        <div className="brand">
          <span className="brand-mark">WeatherCrowe</span>
          <span className="brand-sub">Live telemetry + field notes</span>
        </div>
        <nav className="nav-links">
          <a
            href="/"
            data-active={route.view === 'home'}
            onClick={(event) => {
              event.preventDefault()
              handleNavigate('/')
            }}
          >
            Home
          </a>
          <a
            href="/blog"
            data-active={route.view !== 'home' && route.view !== 'contact'}
            onClick={(event) => {
              event.preventDefault()
              handleNavigate('/blog')
            }}
          >
            Blog
          </a>
          <a
            href="/contact"
            data-active={route.view === 'contact'}
            onClick={(event) => {
              event.preventDefault()
              handleNavigate('/contact')
            }}
          >
            Contact
          </a>
        </nav>
      </header>

      {route.view === 'home' && (
        <div className="app">
          <header className="header">
            <h1>Live Weather Stream</h1>
            <span className={`status ${connectionStatus}`}>
              Connection: {connectionStatus}
            </span>
          </header>

          <WeatherDashboard />
          <hr />
          <DemoAdmin />
        </div>
      )}

      {route.view === 'blog-home' && (
        <BlogHome onSelect={(slug) => handleNavigate(`/blog/${slug}`)} />
      )}

      {route.view === 'blog-post' && route.slug && (
        <BlogPost slug={route.slug} onBack={() => handleNavigate('/blog')} />
      )}

      {route.view === 'contact' && (
        <Contact />
      )}
    </div>
  )
}

export default App
