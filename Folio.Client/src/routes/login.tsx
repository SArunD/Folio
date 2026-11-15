import { useState, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Button, Card, Input } from '@sarund/ui'

export const Route = createFileRoute('/login')({
  component: Login,
})

interface LoginFormState {
  email: string
  password: string
  error: string | null
  pending: boolean
  done: boolean
}

const initial: LoginFormState = {
  email: '',
  password: '',
  error: null,
  pending: false,
  done: false,
}

function Login() {
  return (
    <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0f1115] bg-[radial-gradient(900px_620px_at_50%_40%,rgba(37,99,235,0.18),transparent_62%),radial-gradient(1100px_820px_at_14%_10%,rgba(255,255,255,0.025),transparent_60%),radial-gradient(900px_700px_at_88%_92%,rgba(255,255,255,0.025),transparent_58%)] px-6 py-10 in-data-[theme=light]:bg-[#fafafa] in-data-[theme=light]:bg-[radial-gradient(900px_620px_at_50%_40%,rgba(37,99,235,0.12),transparent_62%),radial-gradient(1100px_820px_at_14%_10%,rgba(24,24,27,0.02),transparent_60%),radial-gradient(900px_700px_at_88%_92%,rgba(24,24,27,0.02),transparent_58%)]">
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,transparent_34%,rgba(9,9,11,0.75)_100%)] in-data-[theme=light]:hidden" />

      <div className="relative z-1 flex w-full max-w-80 flex-col items-stretch gap-5 max-[520px]:max-w-full">
        <header className="pointer-events-none flex flex-col items-center gap-1 text-center">
          <span className="[font-family:var(--ui-font-signature)] text-[38px] font-normal tracking-[0.01em] text-(--ui-accent)">
            Folio
          </span>
          <span className="text-sm text-[#9ca3af] in-data-[theme=light]:text-[#64748b]">
            Your library, reimagined.
          </span>
        </header>

        <LoginForm />
      </div>
    </main>
  )
}

function useLoginForm() {
  const [state, setState] = useState<LoginFormState>(initial)

  const setEmail = (email: string) => setState((s) => ({ ...s, email }))
  const setPassword = (password: string) => setState((s) => ({ ...s, password }))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state.email.trim() || !state.password) {
      setState((s) => ({ ...s, error: 'Enter your email and password to continue.' }))
      return
    }
    setState((s) => ({ ...s, error: null, pending: true }))
    window.setTimeout(
      () => setState((s) => ({ ...s, pending: false, done: true })),
      900,
    )
  }

  return { ...state, setEmail, setPassword, submit }
}

function LoginForm() {
  const { email, password, error, pending, done, setEmail, setPassword, submit } =
    useLoginForm()

  return (
    <Card className="w-full px-5 py-[22px] max-[520px]:px-[22px] max-[520px]:py-[28px]">
      <header className="mb-[18px]">
        <h1 className="m-0 mb-1 [font-family:var(--ui-font-signature)] text-2xl font-normal">
          Sign in
        </h1>
        <p className="m-0 text-sm text-[#9ca3af] in-data-[theme=light]:text-[#64748b]">
          Pick up where you left off.
        </p>
      </header>

      <form className="flex flex-col gap-3.5" onSubmit={submit} noValidate>
        <Input
          label="Email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[#9ca3af] in-data-[theme=light]:text-[#64748b]">
          <input
            type="checkbox"
            name="remember"
            className="size-[15px] cursor-pointer accent-(--ui-accent)"
          />
          <span>Remember me</span>
        </label>

        {error && (
          <p className="m-0 text-[13px] text-[#f87171]" role="alert">
            {error}
          </p>
        )}
        {done && (
          <p className="m-0 text-[13px] text-[#4ade80]" role="status">
            Signed in — welcome to Folio.
          </p>
        )}

        <Button type="submit" size="lg" block disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </Card>
  )
}
