import { ImageResponse } from 'next/og'

// Imagem da prévia do link (WhatsApp, LinkedIn, Facebook, X...). Gerada no build.
export const alt = 'OrbeLead: encontre empresas que precisam do seu serviço'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: 'linear-gradient(135deg, #0B1437 0%, #12205a 60%, #2F6BF0 140%)',
          color: '#fff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              border: '12px solid #fff',
              display: 'flex',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: -22,
                top: -10,
                width: 26,
                height: 26,
                borderRadius: 13,
                background: '#2F6BF0',
              }}
            />
          </div>
          <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: -1 }}>OrbeLead</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2, maxWidth: 980 }}>
            Encontre empresas que precisam do seu serviço
          </div>
          <div style={{ fontSize: 32, color: '#c7d2fe', maxWidth: 960, lineHeight: 1.35 }}>
            Negócios locais sem site, com telefone e mensagem pronta para o WhatsApp.
          </div>
        </div>

        <div style={{ display: 'flex', fontSize: 28, color: '#93a4d8' }}>orbelead.com.br</div>
      </div>
    ),
    size
  )
}
