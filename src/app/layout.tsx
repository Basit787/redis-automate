import type { Metadata } from 'next'
import { Instrument_Sans, Martian_Mono } from 'next/font/google'
import { THEME_SCRIPT } from '@/lib/theme'
import { IndexProvider } from '@/provider'
import './globals.css'

const instrumentSans = Instrument_Sans({
  variable: '--font-instrument-sans',
  subsets: ['latin'],
})

// Only for Redis data: keys, values, commands and live numbers.
const martianMono = Martian_Mono({
  variable: '--font-martian-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  title: {
    default: 'Redis Automate',
    template: '%s · Redis Automate',
  },
  description:
    'Browse keys, watch TTLs run down and monitor your Redis servers live.',
  icons: { icon: '/logo.svg' },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${martianMono.variable} h-full antialiased`}
      // The theme script sets the dark class before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed inline script that applies the saved theme before first paint
          dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <IndexProvider>{children}</IndexProvider>
      </body>
    </html>
  )
}
