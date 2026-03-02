import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [updatesLive, setUpdatesLive] = useState<string>()
  const [updatesMinute, setUpdatesMinute] = useState<string>()
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'open' | 'closed'>('connecting')

  useEffect(() => {
    const eventSource = new EventSource('/api/sse/weather')

    eventSource.onopen = () => setConnectionStatus('open')
    eventSource.onmessage = (event) => {
      const data = event.data ?? '<EMPTY>'
      //alert(data);
      if (data.includes("TimeOfDay")) {
        setUpdatesMinute(data);
      }
      else {
        setUpdatesLive(data)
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
  }, [])

  return (
    <div className="app">
      <header className="header">
        <h1>Live Weather Stream</h1>
        <span className={`status ${connectionStatus}`}>
          Connection: {connectionStatus}
        </span>
      </header>

      <section className="updates"><ul><li>{JSON.stringify(updatesLive)}</li></ul></section>
      <hr />
      <section className="updates"><ul><li>{JSON.stringify(updatesMinute)}</li></ul></section>

    </div>
  )
}

export default App
