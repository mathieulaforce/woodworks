import { useState, type FormEvent } from 'react'
import { ErrorText, Field } from '../components/fields'
import { sendMagicLink } from '../lib/auth'

export function SignInPage() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<unknown>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setState('sending')
    setError(null)
    try {
      await sendMagicLink(email.trim())
      setState('sent')
    } catch (err) {
      setError(err)
      setState('idle')
    }
  }

  return (
    <main className="narrow">
      <h1>Woodworks</h1>
      <p>Design, plan and build your woodworking projects.</p>
      {state === 'sent' ? (
        <p>Check {email} for a sign-in link.</p>
      ) : (
        <form onSubmit={submit} className="stack">
          <Field label="Email">
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button type="submit" disabled={state === 'sending'}>
            Email me a sign-in link
          </button>
          <ErrorText error={error} />
        </form>
      )}
    </main>
  )
}
