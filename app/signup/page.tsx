'use client'
import { useState } from 'react'
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { useRouter } from 'next/navigation'

export default function SignUpPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accountType, setAccountType] = useState('Current Account')
  const [currency, setCurrency] = useState('NGN - Naira')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password)
      const uid = result.user.uid
      const accountNumber = Math.floor(Math.random() * 9000000000 + 1000000000).toString()

      await setDoc(doc(db, 'users', uid), {
        uid,
        fullName,
        email,
        accountType,
        currency,
        accountNumber,
        balance: 0,
        status: 'active',
        isAdmin: false
      })

      await sendEmailVerification(result.user)
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Gradient Header */}
      <div className="h-48 flex flex-col items-center justify-center"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="text-4xl mb-2">💎</div>
        <h1 className="text-2xl font-bold text-white">Create Account</h1>
        <p className="text-blue-100 mt-1 text-sm">Join Profholdings today</p>
      </div>

      {/* Form */}
      <div className="flex-1 bg-gray-50 rounded-t-3xl -mt-6 px-6 py-8 max-w-md mx-auto w-full">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSignUp} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Account Type</label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>Current Account</option>
              <option>Savings Account</option>
              <option>Joint Account</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>NGN - Naira</option>
              <option>USD - Dollar</option>
              <option>GBP - Pound</option>
              <option>EUR - Euro</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 rounded-xl text-white font-bold text-lg mt-4"
            style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center mt-6 text-gray-500">
          Already have an account?{' '}
          <a href="/" className="text-blue-600 font-bold">Sign In</a>
        </p>
      </div>
    </div>
  )
}