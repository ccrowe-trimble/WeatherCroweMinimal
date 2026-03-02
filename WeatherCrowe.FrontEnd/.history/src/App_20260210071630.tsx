import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [updates, setUpdates] = useState<number>(0)
  const [updatesLive, setUpdatesLive] = useState<string>()
  const [updateLiveTime, setUpdatesLiveTime] = useState<Date>()
  const [updatesMinute, setUpdatesMinute] = useState<string>()
  const [updatesMinuteTime, setUpdatesMinuteTime] = useState<Date>()
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'open' | 'closed'>('connecting')

  useEffect(() => {
    const eventSource = new EventSource('/api/sse/weather')

    eventSource.onopen = () => setConnectionStatus('open')
    eventSource.onmessage = (event) => {
      setUpdates((prev) => prev + 1)
      const data = event.data ?? '<EMPTY>'
      //alert(data);
      if (data.includes("TimeOfDay")) {
        setUpdatesMinute(data);
        setUpdatesMinuteTime(new Date());
      }
      else {
        setUpdatesLive(data)
        setUpdatesLiveTime(new Date());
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

      <div>Updates : {updates ?? 'N/A'} {`Last: ${new Date().toLocaleTimeString()}`}</div>

      <section className="updates"><ul><li><code>{updateLiveTime?.toLocaleTimeString()}<br />{JSON.stringify(updatesLive)}</code></li></ul></section>
      <hr />
      <section className="updates"><ul><li><code>{updatesMinuteTime?.toLocaleTimeString()}<br />{JSON.stringify(updatesMinute)}</code></li></ul></section>

    </div>
  )
}

export default App
