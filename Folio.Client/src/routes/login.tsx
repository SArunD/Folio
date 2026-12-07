import { useState, type SubmitEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { ApiError } from '@sarund/api'
import { Button, Card, Checkbox, Form, FormError, FormSuccess, Input } from '@sarund/ui'
import { cn } from '@sarund/ui'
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

interface AuthResponse {
  expiresOn: string
}

function describeAuthError(error: unknown, mode: 'login' | 'signup') {
  if (error instanceof ApiError) {
    if (mode === 'login') {
      if (error.status === 401) return 'Invalid username or password.'
      if (error.status === 429) return 'Too many attempts. Try again in a minute.'
    } else {
      if (error.status === 409) return 'Username or email already exists.'
      if (error.status === 429) return 'Too many attempts. Try again in a minute.'
    }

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

// ---------- Text segmented toggle (Login / Sign Up) ----------
function ModeToggle({
  mode,
  onModeChange,
}: {
  mode: 'login' | 'signup'
  onModeChange: (newMode: 'login' | 'signup') => void
}) {
  const isLogin = mode === 'login'
  return (
      <div
        role="group"
        aria-label="Auth mode"
        className="flex items-center gap-1 self-center rounded-full border border-(--ui-border) bg-white/4 p-1 in-data-[theme=light]:bg-zinc-900/4 max-w-[240px] mx-auto"
      >
        <button
          type="button"
          aria-pressed={isLogin}
          aria-label="Sign In"
          onClick={() => onModeChange('login')}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium cursor-pointer transition-colors',
            isLogin
              ? 'bg-white/12 text-(--ui-text) in-data-[theme=light]:bg-zinc-900/12'
              : 'text-(--ui-text-dim) hover:text-(--ui-text)',
          )}
        >
          <span className="material-icons material-symbols-outlined" aria-hidden="true">login</span>
          Sign In
        </button>
        <button
          type="button"
          aria-pressed={!isLogin}
          aria-label="Sign Up"
          onClick={() => onModeChange('signup')}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium cursor-pointer transition-colors',
            !isLogin
              ? 'bg-white/12 text-(--ui-text) in-data-[theme=light]:bg-zinc-900/12'
              : 'text-(--ui-text-dim) hover:text-(--ui-text)',
          )}
        >
          <span className="material-icons material-symbols-outlined" aria-hidden="true">person_add</span>
          Sign Up
        </button>
      </div>
  )
}

// ---------- Login Form Component ----------
function LoginForm() {
  const navigate = useNavigate()
  const [state, setState] = useState<{
    username: string
    password: string
    remember: boolean
    error: string | null
    pending: boolean
    done: boolean
  }>({
    username: '',
    password: '',
    remember: false,
    error: null,
    pending: false,
    done: false,
  })

  const setUsername = (username: string) =>
    setState((s) => ({ ...s, username }))
  const setPassword = (password: string) =>
    setState((s) => ({ ...s, password }))
  const setRemember = (remember: boolean) =>
    setState((s) => ({ ...s, remember }))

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
        error: describeAuthError(error, 'login'),
      }))
      return
    }

    setState((s) => ({ ...s, pending: true, done: true }))
    await new Promise((resolve) => setTimeout(resolve, 800))
    await navigate({ to: '/', replace: true })
  }

  return (
    <Card className="w-full px-5 py-5.5 max-[520px]:px-5.5 max-[520px]:py-7">
      <header className="mb-4.5">
        <h1 className="m-0 mb-1 [font-family:var(--ui-font-signature)] text-2xl font-normal">
          Sign In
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
          disabled={state.pending}
          value={state.username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
          disabled={state.pending}
          value={state.password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Checkbox
          label="Remember me"
          name="remember"
          checked={state.remember}
          disabled={state.pending}
          onChange={(event) => setRemember(event.target.checked)}
        />

        {state.error && <FormError>{state.error}</FormError>}
        {state.done && <FormSuccess>Signed In — Welcome to Folio!</FormSuccess>}

        <Button type="submit" size="lg" block disabled={state.pending} loading={state.pending && !state.done}>
          {state.done ? 'Signed In' : state.pending ? 'Signing In…' : 'Sign In'}
        </Button>
      </Form>
    </Card>
  )
}

// ---------- Signup Form Component ----------
function SignupForm() {
  const navigate = useNavigate()
  const [state, setState] = useState<{
    username: string
    email: string
    password: string
    remember: boolean
    error: string | null
    pending: boolean
    done: boolean
  }>({
    username: '',
    email: '',
    password: '',
    remember: false,
    error: null,
    pending: false,
    done: false,
  })

  const setUsername = (username: string) =>
    setState((s) => ({ ...s, username }))
  const setEmail = (email: string) =>
    setState((s) => ({ ...s, email }))
  const setPassword = (password: string) =>
    setState((s) => ({ ...s, password }))
  const setRemember = (remember: boolean) =>
    setState((s) => ({ ...s, remember }))

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state.username.trim() || !state.email.trim() || !state.password) {
      setState((s) => ({ ...s, error: 'Enter your username, email and password to continue.' }))
      return
    }

    setState((s) => ({ ...s, error: null, pending: true }))

    try {
      // Step 1: Create user
      await api.post('/users', {
        username: state.username.trim(),
        email: state.email.trim(),
        password: state.password,
      })

      // Step 2: Auto-login
      await api.post<AuthResponse>('/auth/authenticate', {
        username: state.username.trim(),
        password: state.password,
        rememberMe: state.remember,
      })
    } catch (error) {
      setState((s) => ({
        ...s,
        pending: false,
        error: describeAuthError(error, 'signup'),
      }))
      return
    }

    setState((s) => ({ ...s, pending: true, done: true }))
    await new Promise((resolve) => setTimeout(resolve, 800))
    await navigate({ to: '/', replace: true })
  }

  return (
    <Card className="w-full px-5 py-5.5 max-[520px]:px-5.5 max-[520px]:py-7">
      <header className="mb-4.5">
        <h1 className="m-0 mb-1 [font-family:var(--ui-font-signature)] text-2xl font-normal">
          Sign Up
        </h1>
        <p className="m-0 text-sm text-[#9ca3af] in-data-[theme=light]:text-[#64748b]">
          Create your account.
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
          disabled={state.pending}
          value={state.username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Input
          label="Email"
          type="email"
          name="email"
          placeholder="your-email@example.com"
          autoComplete="email"
          required
          disabled={state.pending}
          value={state.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
          disabled={state.pending}
          value={state.password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Checkbox
          label="Remember me"
          name="remember"
          checked={state.remember}
          disabled={state.pending}
          onChange={(event) => setRemember(event.target.checked)}
        />

        {state.error && <FormError>{state.error}</FormError>}
        {state.done && <FormSuccess>Signed Up — Welcome to Folio!</FormSuccess>}

        <Button type="submit" size="lg" block disabled={state.pending} loading={state.pending && !state.done}>
          {state.done ? 'Signed Up' : state.pending ? 'Signing Up…' : 'Sign Up'}
        </Button>
      </Form>
    </Card>
  )
}

// ---------- Main Login Page ----------
function Login() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  const switchMode = (newMode: 'login' | 'signup') => {
    setMode(newMode)
  }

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

        <ModeToggle mode={mode} onModeChange={switchMode} />

        <div className="flex-1 min-w-0">
          {mode === 'login' ? (
            <LoginForm />
          ) : (
            <SignupForm />
          )}
        </div>
      </div>
    </main>
  )
}