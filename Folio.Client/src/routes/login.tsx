import { useState, type SubmitEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { ApiError } from '@sarund/api'
import { Button, Card, Checkbox, Form, FormError, FormSuccess, Input } from '@sarund/ui'
import { api } from '../lib/api'
import { getCurrentUser, setCurrentUser } from '../lib/auth'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (user) {
      setCurrentUser(user)
      throw redirect({ to: '/', replace: true })
    }
  },
  component: Login,
})

interface LoginFormState {
  username: string
  password: string
  remember: boolean
  error: string | null
  pending: boolean
  done: boolean
}

interface AuthResponse {
  expiresOn: string
}

const initial: LoginFormState = {
  username: '',
  password: '',
  remember: false,
  error: null,
  pending: false,
  done: false,
}

function describeLoginError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Invalid username or password.'
    if (error.status === 429) return 'Too many attempts. Try again in a minute.'

    try {
      const body: unknown = JSON.parse(error.body)
      if (typeof body === 'string') return body
      if (
        body !== null &&
        typeof body === 'object' &&
        'message' in body &&
        typeof body.message === 'string'
      ) {
        return body.message
      }
    } catch {
      // Fall through to the generic message.
    }
  }

  return 'Could not reach the server. Try again.'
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
  const navigate = useNavigate()
  const [state, setState] = useState<LoginFormState>(initial)

  const setUsername = (username: string) => setState((s) => ({ ...s, username }))
  const setPassword = (password: string) => setState((s) => ({ ...s, password }))
  const setRemember = (remember: boolean) => setState((s) => ({ ...s, remember }))

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state.username.trim() || !state.password) {
      setState((s) => ({ ...s, error: 'Enter your username and password to continue.' }))
      return
    }

    setState((s) => ({ ...s, error: null, pending: true }))

    try {
      await api.post<AuthResponse>('/auth/authenticate', {
        username: state.username.trim(),
        password: state.password,
        rememberMe: state.remember,
      })
    } catch (error) {
      setState((s) => ({
        ...s,
        pending: false,
        error: describeLoginError(error),
      }))
      return
    }

    setState((s) => ({ ...s, pending: true, done: true }))
    await new Promise((resolve) => setTimeout(resolve, 800))
    await navigate({ to: '/', replace: true })
  }

  return { ...state, setUsername, setPassword, setRemember, submit }
}

function LoginForm() {
  const {
    username,
    password,
    remember,
    error,
    pending,
    done,
    setUsername,
    setPassword,
    setRemember,
    submit,
  } = useLoginForm()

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

      <Form onSubmit={submit}>
        <Input
          label="Username"
          type="text"
          name="username"
          placeholder="your-username"
          autoComplete="username"
          required
          disabled={pending}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
          disabled={pending}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Checkbox
          label="Remember me"
          name="remember"
          checked={remember}
          disabled={pending}
          onChange={(event) => setRemember(event.target.checked)}
        />

        {error && <FormError>{error}</FormError>}
        {done && <FormSuccess>Signed In — Welcome to Folio!</FormSuccess>}

        <Button type="submit" size="lg" block disabled={pending} loading={pending && !done}>
          {done ? 'Signed In' : pending ? 'Signing In…' : 'Sign In'}
        </Button>
      </Form>
    </Card>
  )
}
