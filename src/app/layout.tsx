import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { SoundProvider } from '@/context/sound-context';
import { TranslationProvider } from '@/context/translation-context';

export const metadata: Metadata = {
  title: 'Womens Card Clash Champions 2026',
  description: 'The Ultimate TCG Game of valor and strategy.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Alegreya:wght@400;700&family=PT+Sans:wght@400;700&family=Bebas+Neue&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased bg-background">
        <FirebaseClientProvider>
          <TranslationProvider>
            <SoundProvider>
              {children}
              <Toaster />
            </SoundProvider>
          </TranslationProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
