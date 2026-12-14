import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { safeRedirectPath } from '@/lib/safeRedirect'

/**
 * Destino dos links enviados por e-mail pelo Supabase (confirmação de cadastro e
 * recuperação de senha). Troca o código do link por uma sessão (cookie) e redireciona.
 *
 * Aceita os dois formatos do Supabase:
 *  - ?code=...                  (fluxo PKCE, padrão do @supabase/ssr)
 *  - ?token_hash=...&type=...   (templates de e-mail personalizados)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const next = safeRedirectPath(searchParams.get('next'))
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null

  const supabase = await createClient()

  let failed = true
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    failed = Boolean(error)
    if (error) console.error('Falha ao trocar código por sessão:', error.message)
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    failed = Boolean(error)
    if (error) console.error('Falha ao verificar link de e-mail:', error.message)
  }

  if (failed) {
    const url = new URL('/login', origin)
    url.searchParams.set('error', 'link_invalido')
    return NextResponse.redirect(url)
  }

  return NextResponse.redirect(new URL(next, origin))
}
