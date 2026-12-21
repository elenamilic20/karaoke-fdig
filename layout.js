export const metadata = { title: "Karaoke ocenjivanje" };

export default function RootLayout({ children }) {
  return (
    <html lang="sr">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
