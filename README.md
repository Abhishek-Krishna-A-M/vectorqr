# VectorQR

A modern QR code generator with customizable styles, colors, and logo support. Built with React and Vite.

## Why does this exist?

A dev (that's me) got fed up with QR generators that were bad, full of ads, paywalled, or otherwise painful to use. So he built one for himself — and for anyone else who just wants something clean.

## Features

- **Split workspace.** Customization on the left, live preview and download on the right
- **Live preview.** The code redraws as you type
- **6 dot styles.** Dots, Square, Rounded, Extra, Classy, Smooth
- **Custom colors.** Solid or linear gradient fill, plus a background color
- **Contrast check.** Warns you when the foreground and background are too close to scan
- **Center logo.** Upload any image, with adjustable size
- **Quiet zone.** Border width as a percentage of the code
- **Export.** PNG, SVG, or JPEG at 512 to 4096 px, named after the URL you entered

## Getting Started

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm dev

# Build for production
pnpm build
```

## Tech Stack

- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- [qr-code-styling](https://github.com/nicehash/qr-code-styling)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Phosphor Icons](https://phosphoricons.com/)
