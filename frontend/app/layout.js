import './globals.css';
import './cloudbeds.css';
import BookingBridge from './booking-bridge';

export const metadata = {
  title: 'The Jonathan Jasper Wright Inn',
  description: 'A restored inn in downtown Charleston, South Carolina.'
};

export default function RootLayout({ children }) {
  return <html lang="en-US">
    <head>
      <link rel="icon" type="image/png" href="/img/mark-dark.png" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600&family=Source+Code+Pro:wght@400;500&display=swap" rel="stylesheet" />
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet" />
    </head>
    <body>
      {children}
      <BookingBridge />
    </body>
  </html>;
}
