'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc } from 'firebase/firestore'
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import { useRouter } from 'next/navigation'

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) setUser(userDoc.data())
    })
    return () => unsubscribe()
  }, [])

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      setLoading(false)
      return
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    try {
      const firebaseUser = auth.currentUser!
      const credential = EmailAuthProvider.credential(
        firebaseUser.email!, currentPassword
      )
      await reauthenticateWithCredential(firebaseUser, credential)
      await updatePassword(firebaseUser, newPassword)
      setSuccess('Password updated successfully!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setError('Current password is incorrect')
    } finally {
      setLoading(false)
    }
  }

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
      <div className="text-white text-xl">Loading...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="h-48 flex flex-col items-center justify-center"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-3xl mb-2">
          👤
        </div>
        <h1 className="text-xl font-bold text-white">{user.fullName}</h1>
      </div>

      <div className="max-w-md mx-auto px-6 py-8 bg-gray-50 rounded-t-3xl -mt-6">
        <button onClick={() => router.push('/dashboard')}
          className="mb-6 px-4 py-2 rounded-xl text-blue-600 font-bold text-sm"
          style={{backgroundColor: '#E8EDFF'}}>
          ← Back
        </button>

        {/* Personal Details */}
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">👤 Personal Details</h2>
          {[
            { label: 'Full Name', value: user.fullName },
            { label: 'Email', value: user.email },
            { label: 'Account Type', value: user.accountType },
            { label: 'Currency', value: user.currency },
            { label: 'Account Number', value: user.accountNumber },
            { label: 'Status', value: user.status },
          ].map((item) => (
            <div key={item.label} className="py-3 border-b border-gray-100 last:border-0">
              <p className="text-gray-500 text-xs">{item.label}</p>
              <p className="font-bold text-gray-900 mt-1">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4">🔒 Change Password</h2>

          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
          {success && <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 text-sm">{success}</div>}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-xl text-white font-bold text-lg"
              style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}