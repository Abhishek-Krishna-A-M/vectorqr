import { useCallback, useEffect, useRef, useState } from 'react'
import QRCodeStyling from 'qr-code-styling'
import './App.css'

const STYLES = [
  { id: 'dots', label: 'Dots', dots: 'circle', corners: 'circle' },
  { id: 'squares', label: 'Square', dots: 'square', corners: 'square' },
  { id: 'rounded', label: 'Rounded', dots: 'rounded', corners: 'rounded' },
  { id: 'extra-rounded', label: 'Extra', dots: 'extra-rounded', corners: 'extra-rounded' },
  { id: 'classy', label: 'Classy', dots: 'classy', corners: 'classy' },
  { id: 'classy-rounded', label: 'Smooth', dots: 'classy-rounded', corners: 'classy-rounded' },
]

export default function App() {
  const [text, setText] = useState('https://example.com')
  const [fgColor, setFgColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [style, setStyle] = useState('dots')
  const [logo, setLogo] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [logoScale, setLogoScale] = useState(0.25)
  const [margin, setMargin] = useState(10)
  const previewRef = useRef(null)
  const qrRef = useRef(null)

  const buildQR = useCallback(() => {
    const s = STYLES.find((o) => o.id === style)

    const qr = new QRCodeStyling({
      width: 300,
      height: 300,
      data: text || ' ',
      margin,
      backgroundOptions: { color: bgColor },
      dotsOptions: { color: fgColor, type: s.dots },
      cornersSquareOptions: { type: s.corners, color: fgColor },
      cornersDotOptions: { type: s.corners, color: fgColor },
      imageOptions: { hideBackgroundDots: true, imageSize: logoScale, margin: 4 },
    })

    if (logo) qr.update({ image: logo })

    qrRef.current = qr

    if (previewRef.current) {
      previewRef.current.innerHTML = ''
      qr.append(previewRef.current)
    }
  }, [text, fgColor, bgColor, style, logo, logoScale, margin])

  useEffect(() => {
    buildQR()
  }, [buildQR])

  const onLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setLogo(ev.target?.result)
      setLogoPreview(ev.target?.result)
    }
    reader.readAsDataURL(file)
  }

  const clearLogo = () => {
    setLogo(null)
    setLogoPreview(null)
  }

  const download = async (fmt) => {
    if (!qrRef.current) return
    const blob = await qrRef.current.getRawData(fmt)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `qr-code.${fmt === 'svg' ? 'svg' : 'png'}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app">
      {/* Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #f1f5f9',
      }}>
        <div style={{
          maxWidth: 960,
          margin: '0 auto',
          padding: '0 20px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph ph-qr-code" style={{ fontSize: 22, color: '#6366f1' }}></i>
            <span style={{ fontWeight: 700, fontSize: 17, color: '#0f172a', letterSpacing: '-0.02em' }}>
              QR Studio
            </span>
          </div>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>
            Make QR codes that stand out
          </span>
        </div>
      </header>

      <main className="main">
        {/* Hero: QR + Download */}
        <div className="hero">
          <div className="qr-canvas">
            <div ref={previewRef} />
          </div>

          <div className="hero-actions">
            <button className="btn-download" onClick={() => download('png')}>
              <i className="ph ph-download-simple" style={{ fontSize: 18 }}></i>
              Download PNG
            </button>
            <button className="btn-download-alt" onClick={() => download('svg')}>
              <i className="ph ph-download-simple" style={{ fontSize: 18 }}></i>
              Download SVG
            </button>
          </div>

          <p className="char-count">
            {text ? `${text.length} characters encoded` : 'Type something to generate a QR code'}
          </p>
        </div>

        {/* Controls */}
        <div className="controls">
          {/* Content */}
          <div className="ctrl">
            <div className="ctrl-label">
              <i className="ph ph-textbox"></i>
              Content
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste a URL or type any text..."
              rows={3}
            />
          </div>

          {/* Style */}
          <div className="ctrl">
            <div className="ctrl-label">
              <i className="ph ph-squares-four"></i>
              Dot style
            </div>
            <div className="style-grid">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  className={`style-btn ${style === s.id ? 'active' : ''}`}
                  onClick={() => setStyle(s.id)}
                >
                  <div className="style-dots">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        style={{
                          borderRadius:
                            s.dots === 'circle' ? '50%' :
                            s.dots === 'rounded' ? '2px' :
                            s.dots === 'extra-rounded' ? '3px' :
                            s.dots === 'classy' ? '2px 2px 0 0' :
                            s.dots === 'classy-rounded' ? '2px 2px 1px 1px' : '1px',
                        }}
                      />
                    ))}
                  </div>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div className="ctrl">
            <div className="ctrl-label">
              <i className="ph ph-palette"></i>
              Colors
            </div>
            <div className="colors-row">
              <div className="color-swatch">
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                />
                <div>
                  <div className="color-label">Foreground</div>
                  <div className="color-hex">{fgColor}</div>
                </div>
              </div>
              <div className="color-swatch">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                />
                <div>
                  <div className="color-label">Background</div>
                  <div className="color-hex">{bgColor}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Logo */}
          <div className="ctrl">
            <div className="ctrl-label">
              <i className="ph ph-image"></i>
              Center logo
            </div>
            {logoPreview ? (
              <div className="logo-added">
                <img src={logoPreview} alt="Your logo" className="logo-thumb" />
                <div className="logo-meta">
                  <p>Logo embedded</p>
                  <button onClick={clearLogo}>Remove</button>
                </div>
              </div>
            ) : (
              <label className="logo-drop">
                <input type="file" accept="image/*" onChange={onLogoUpload} />
                <div className="logo-drop-text">
                  <i className="ph ph-upload-simple"></i>
                  Click to upload an image
                </div>
              </label>
            )}
            {logo && (
              <div style={{ marginTop: 14 }}>
                <div className="ctrl-label" style={{ marginBottom: 8 }}>
                  Logo size — {Math.round(logoScale * 100)}%
                </div>
                <div className="slider-row">
                  <input
                    type="range"
                    min={0.1}
                    max={0.4}
                    step={0.01}
                    value={logoScale}
                    onChange={(e) => setLogoScale(parseFloat(e.target.value))}
                  />
                  <span className="slider-val">{Math.round(logoScale * 100)}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Margin */}
          <div className="ctrl">
            <div className="ctrl-label">
              <i className="ph ph-arrows-out-simple"></i>
              Quiet zone
            </div>
            <div className="slider-row">
              <input
                type="range"
                min={0}
                max={30}
                value={margin}
                onChange={(e) => setMargin(parseInt(e.target.value))}
              />
              <span className="slider-val">{margin}px</span>
            </div>
          </div>
        </div>
      </main>

      <footer className="footer">
        QR Studio &mdash; open source, no tracking, runs in your browser.
      </footer>
    </div>
  )
}
