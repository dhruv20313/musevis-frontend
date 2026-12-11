import './globals.css';

export const metadata = { title: 'MuseVis — Feel the frequency' };
export const viewport = { themeColor: '#090b12' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
