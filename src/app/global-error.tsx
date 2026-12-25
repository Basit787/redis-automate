'use client'

// Replaces the root layout, so it can't rely on globals.css or the app fonts.
export default function GlobalError({
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f3f4f1',
          color: '#1c2321',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <title>Something went wrong · Redis Automate</title>
        <main style={{ maxWidth: 420, padding: 24 }}>
          <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>
            Redis Automate stopped working
          </h1>
          <p style={{ color: '#5f6b66', margin: '0 0 20px' }}>
            The app hit an error it couldn't recover from. Reload to try again.
          </p>
          <button
            type="button"
            onClick={retry}
            style={{
              background: '#1c2321',
              color: '#f3f4f1',
              border: 0,
              borderRadius: 8,
              padding: '10px 16px',
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  )
}
