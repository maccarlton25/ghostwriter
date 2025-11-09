import "./globals.css";

export const metadata = {
  title: "Ghostwriter",
  description: "It's like Cursor for writing."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
