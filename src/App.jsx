import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import QRCodeStyling from 'qr-code-styling'
import './App.css'

const PREVIEW_SIZE = 640

const STYLES = [
  { id: 'dots', label: 'Dots', dots: 'circle', corners: 'circle' },
  { id: 'squares', label: 'Square', dots: 'square', corners: 'square' },
  { id: 'rounded', label: 'Rounded', dots: 'rounded', corners: 'rounded' },
  { id: 'extra-rounded', label: 'Extra', dots: 'extra-rounded', corners: 'extra-rounded' },
  { id: 'classy', label: 'Classy', dots: 'classy', corners: 'classy' },
  { id: 'classy-rounded', label: 'Smooth', dots: 'classy-rounded', corners: 'classy-rounded' },
]

const FORMATS = [
  { id: 'png', ext: 'png', label: 'PNG', note: 'Lossless and the safest choice for scanning. Use this for print, slides, and packaging.' },
  { id: 'svg', ext: 'svg', label: 'SVG', note: 'Vector file. Stays sharp at any size, so it is the best pick for designers and large prints.' },
  { id: 'jpeg', ext: 'jpg', label: 'JPEG', note: 'Compressed photo format with no transparency. Fine for web use, but avoid it for small printed codes.' },
]

const EXPORT_SIZES = [512, 1024, 2048, 4096]

const DEFAULTS = {
  style: 'dots',
  fill: 'solid',
  fgColor: '#111827',
  bgColor: '#ffffff',
  fromColor: '#6366f1',
  toColor: '#ec4899',
  gradientAngle: 135,
  logoScale: 0.25,
  quiet: 8,
  format: 'png',
  exportSize: 1024,
}

const luminance = (hex) => {
  const raw = hex.replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(full.slice(i, i + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrastRatio = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

class PreviewBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('VectorQR could not encode this text', error)
    this.props.onFailure()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="stage">
        <div className="stage-overlay is-static">
          <i className="ph ph-warning-circle" aria-hidden="true" />
          <p>
            This text is too long to encode. Shorten it, or remove the center logo to free up space.
          </p>
        </div>
      </div>
    )
  }
}

function ColorField({ label, value, onChange }) {
  return (
    <label className="color-field">
      <span className="color-chip" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      </span>
      <span className="color-meta">
        <span className="color-name">{label}</span>
        <span className="color-value">{value}</span>
      </span>
    </label>
  )
}

function Slider({ value, min, max, step = 1, onChange, format }) {
  return (
    <div className="slider-row">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <span className="slider-val">{format(value)}</span>
    </div>
  )
}

export default function App() {
  const [text, setText] = useState('https://example.com')
  const [style, setStyle] = useState(DEFAULTS.style)
  const [fill, setFill] = useState(DEFAULTS.fill)
  const [fgColor, setFgColor] = useState(DEFAULTS.fgColor)
  const [bgColor, setBgColor] = useState(DEFAULTS.bgColor)
  const [fromColor, setFromColor] = useState(DEFAULTS.fromColor)
  const [toColor, setToColor] = useState(DEFAULTS.toColor)
  const [gradientAngle, setGradientAngle] = useState(DEFAULTS.gradientAngle)
  const [logo, setLogo] = useState(null)
  const [logoScale, setLogoScale] = useState(DEFAULTS.logoScale)
  const [quiet, setQuiet] = useState(DEFAULTS.quiet)
  const [format, setFormat] = useState(DEFAULTS.format)
  const [exportSize, setExportSize] = useState(DEFAULTS.exportSize)
  const [busy, setBusy] = useState(false)
  const [encodeFailed, setEncodeFailed] = useState(false)

  const previewRef = useRef(null)
  const qrRef = useRef(null)

  const marginFor = useCallback(
    (canvasSize) =>
      Math.max(0, Math.min(Math.floor(canvasSize / 3), Math.round((quiet / 100) * canvasSize))),
    [quiet],
  )

  const contrast = useMemo(() => {
    const inks = fill === 'gradient' ? [fromColor, toColor] : [fgColor]
    return Math.min(...inks.map((ink) => contrastRatio(ink, bgColor)))
  }, [fill, fgColor, fromColor, toColor, bgColor])

  const fileBase = useMemo(() => {
    const value = text.trim()
    if (!value) return 'qrcode'
    const tidy = (input) =>
      input
        .replace(/[^a-z0-9._-]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64)
        .toLowerCase()
    try {
      const url = new URL(value)
      const host = url.hostname.replace(/^www\./, '')
      const tail = url.pathname.split('/').filter(Boolean).pop() ?? ''
      return tidy([host, tail].filter(Boolean).join('-')) || 'qrcode'
    } catch {
      return 'qrcode'
    }
  }, [text])

  const buildQR = useCallback(() => {
    const shape = STYLES.find((option) => option.id === style)
    const paint =
      fill === 'gradient'
        ? {
            gradient: {
              type: 'linear',
              rotation: (gradientAngle * Math.PI) / 180,
              colorStops: [
                { offset: 0, color: fromColor },
                { offset: 1, color: toColor },
              ],
            },
          }
        : { color: fgColor }

    const qr = new QRCodeStyling({
      width: PREVIEW_SIZE,
      height: PREVIEW_SIZE,
      data: text || ' ',
      margin: marginFor(PREVIEW_SIZE),
      backgroundOptions: { color: bgColor },
      dotsOptions: { type: shape.dots, ...paint },
      cornersSquareOptions: { type: shape.corners, ...paint },
      cornersDotOptions: { type: shape.corners, ...paint },
      imageOptions: { hideBackgroundDots: true, imageSize: logoScale, margin: 4 },
    })

    if (logo) qr.update({ image: logo })
    qrRef.current = qr

    if (previewRef.current) {
      previewRef.current.replaceChildren()
      qr.append(previewRef.current)
    }
  }, [text, style, fill, fgColor, fromColor, toColor, gradientAngle, bgColor, logo, logoScale, marginFor])

  useEffect(() => {
    buildQR()
  }, [buildQR])

  const onTextChange = (value) => {
    setEncodeFailed(false)
    setText(value)
  }

  const onLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => setLogo(event.target?.result ?? null)
    reader.readAsDataURL(file)
  }

  const resetAppearance = () => {
    setStyle(DEFAULTS.style)
    setFill(DEFAULTS.fill)
    setFgColor(DEFAULTS.fgColor)
    setBgColor(DEFAULTS.bgColor)
    setFromColor(DEFAULTS.fromColor)
    setToColor(DEFAULTS.toColor)
    setGradientAngle(DEFAULTS.gradientAngle)
    setLogo(null)
    setLogoScale(DEFAULTS.logoScale)
    setQuiet(DEFAULTS.quiet)
  }

  const download = async () => {
    const qr = qrRef.current
    if (!qr || busy || encodeFailed) return
    setBusy(true)
    try {
      qr.update({ width: exportSize, height: exportSize, margin: marginFor(exportSize) })
      const blob = await qr.getRawData(format)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${fileBase}.${FORMATS.find((f) => f.id === format).ext}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } finally {
      qr.update({ width: PREVIEW_SIZE, height: PREVIEW_SIZE, margin: marginFor(PREVIEW_SIZE) })
      setBusy(false)
    }
  }

  const activeFormat = FORMATS.find((f) => f.id === format)

  return (
    <div className="app">
      <header className="site-header">
        <div className="header-inner">
          <a
            className="brand"
            href="https://github.com/Abhishek-Krishna-A-M/vectorqr"
            target="_blank"
            rel="noopener noreferrer"
            title="View VectorQR on GitHub"
          >
            <i className="ph ph-qr-code" aria-hidden="true" />
            <span className="brand-name">VectorQR</span>
            <span className="tagline">Make QR codes that stand out</span>
          </a>
        </div>
      </header>

      <main className="shell">
        <div className="panel">
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">
                <i className="ph ph-textbox" aria-hidden="true" />
                Content
              </h2>
              <span className="card-meta">
                {text.length} {text.length === 1 ? 'character' : 'characters'}
              </span>
            </div>
            <textarea
              className="text-input"
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Paste a URL or type any text"
              rows={3}
            />
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">
                <i className="ph ph-squares-four" aria-hidden="true" />
                Dot style
              </h2>
            </div>
            <div className="style-grid">
              {STYLES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`style-btn ${style === option.id ? 'is-on' : ''}`}
                  aria-pressed={style === option.id}
                  onClick={() => setStyle(option.id)}
                >
                  <span className="style-dots">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        style={{
                          borderRadius:
                            option.dots === 'circle' ? '50%' :
                            option.dots === 'rounded' ? '2px' :
                            option.dots === 'extra-rounded' ? '3px' :
                            option.dots === 'classy' ? '2px 2px 0 0' :
                            option.dots === 'classy-rounded' ? '2px 2px 1px 1px' : '1px',
                        }}
                      />
                    ))}
                  </span>
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">
                <i className="ph ph-palette" aria-hidden="true" />
                Colors
              </h2>
            </div>

            <div className="seg seg-2" role="radiogroup" aria-label="Fill type">
              <button
                type="button"
                role="radio"
                aria-checked={fill === 'solid'}
                className={`seg-btn ${fill === 'solid' ? 'is-on' : ''}`}
                onClick={() => setFill('solid')}
              >
                Solid
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={fill === 'gradient'}
                className={`seg-btn ${fill === 'gradient' ? 'is-on' : ''}`}
                onClick={() => setFill('gradient')}
              >
                Gradient
              </button>
            </div>

            <div className="color-list">
              {fill === 'solid' ? (
                <ColorField label="Foreground" value={fgColor} onChange={setFgColor} />
              ) : (
                <>
                  <ColorField label="From" value={fromColor} onChange={setFromColor} />
                  <ColorField label="To" value={toColor} onChange={setToColor} />
                </>
              )}
              <ColorField label="Background" value={bgColor} onChange={setBgColor} />
            </div>

            {fill === 'gradient' && (
              <div className="field">
                <span className="field-label">Angle</span>
                <Slider
                  value={gradientAngle}
                  min={0}
                  max={360}
                  onChange={setGradientAngle}
                  format={(v) => `${v}\u00b0`}
                />
              </div>
            )}

            {contrast < 3 && (
              <p className="notice notice-warn">
                <i className="ph ph-warning" aria-hidden="true" />
                Low contrast. Scanners need a clear difference between the two colors, so darken the
                foreground or lighten the background.
              </p>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">
                <i className="ph ph-image" aria-hidden="true" />
                Center logo
              </h2>
            </div>
            {logo ? (
              <div className="logo-row">
                <img src={logo} alt="" className="logo-thumb" />
                <span className="logo-meta">Embedded in the center</span>
                <button type="button" className="ghost-btn" onClick={() => setLogo(null)}>
                  <i className="ph ph-trash" aria-hidden="true" />
                  Remove
                </button>
              </div>
            ) : (
              <label className="logo-drop">
                <input type="file" accept="image/*" onChange={onLogoUpload} />
                <i className="ph ph-upload-simple" aria-hidden="true" />
                Click to upload an image
              </label>
            )}
            {logo && (
              <div className="field">
                <span className="field-label">Logo size</span>
                <Slider
                  value={logoScale}
                  min={0.1}
                  max={0.4}
                  step={0.01}
                  onChange={setLogoScale}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
                <p className="card-note">
                  A logo covers the dots underneath it. Past roughly a quarter of the code's width,
                  scanners start to struggle.
                </p>
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">
                <i className="ph ph-arrows-out-simple" aria-hidden="true" />
                Quiet zone
              </h2>
            </div>
            <Slider value={quiet} min={0} max={30} onChange={setQuiet} format={(v) => `${v}%`} />
            <p className="card-note">
              The blank border on each side, as a share of the code's width. It is what lets a
              scanner find the edges of the code.
            </p>
          </section>

          <div className="panel-foot">
            <button type="button" className="link-btn" onClick={resetAppearance}>
              <i className="ph ph-arrow-counter-clockwise" aria-hidden="true" />
              Reset appearance
            </button>
          </div>
        </div>

        <div className="output">
          <section className="card preview-card">
            <PreviewBoundary key={text} onFailure={() => setEncodeFailed(true)}>
              <div className="stage">
                <div className="stage-canvas" ref={previewRef} />
              </div>
            </PreviewBoundary>
            <p className="preview-meta">
              <span>
                {exportSize} &times; {exportSize}
              </span>
              <span className="sep" />
              <span>{activeFormat.label}</span>
            </p>
          </section>

          <section className="card export-card">
            <div className="card-head">
              <h2 className="card-title">
                <i className="ph ph-download-simple" aria-hidden="true" />
                Download
              </h2>
            </div>

            <div className="seg seg-3" role="radiogroup" aria-label="File format">
              {FORMATS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={format === option.id}
                  className={`seg-btn ${format === option.id ? 'is-on' : ''}`}
                  onClick={() => setFormat(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="export-size">
                Size
              </label>
              <div className="select-wrap">
                <select
                  id="export-size"
                  className="select"
                  value={exportSize}
                  onChange={(e) => setExportSize(parseInt(e.target.value))}
                >
                  {EXPORT_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size} &times; {size} px
                    </option>
                  ))}
                </select>
                <i className="ph ph-caret-down select-caret" aria-hidden="true" />
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={download}
              disabled={busy || encodeFailed}
            >
              <i className={`ph ${busy ? 'spinner ph-circle-notch' : 'ph-download-simple'}`} aria-hidden="true" />
              {busy ? 'Preparing' : `Download ${activeFormat.label}`}
            </button>

            <p className="card-note">{activeFormat.note}</p>
          </section>
        </div>
      </main>

      <footer className="footer">
        <p>VectorQR - open source, no tracking, runs in your browser.</p>
        <div className="footer-credits">
          <a
            className="powered-by"
            href="https://webernyx.in"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Powered by</span>
            <img src="/webernyx-violet-horizontal.png" alt="Webernyx" />
          </a>
        </div>
      </footer>
    </div>
  )
}
