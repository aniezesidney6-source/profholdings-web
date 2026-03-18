'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc } from 'firebase/firestore'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'

export default function ReceivePage() {
  const [user, setUser] = useState<any>(null)
  const [qrCode, setQrCode] = useState('')
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) {
        const userData = userDoc.data()
        setUser(userData)
        generateQRCode(userData.accountNumber)
      }
    })
    return () => unsubscribe()
  }, [])

  const generateQRCode = async (accountNumber: string) => {
    try {
      const qr = await QRCode.toDataURL(accountNumber)
      setQrCode(qr)
    } catch (err) {
      console.error(err)
    }
  }

  const handleShare = () => {
    const shareText = `Send money to ${user?.fullName}\nAccount Number: ${user?.accountNumber}\nBank: Profholdings`
    if (navigator.share) {
      navigator.share({ title: 'My Profholdings Account', text: shareText })
    } else {
      navigator.clipboard.writeText(shareText)
      alert('Account details copied to clipboard!')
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
      <div className="h-40 flex flex-col items-center justify-center"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="text-4xl mb-2">📥</div>
        <h1 className="text-2xl font-bold text-white">Receive Money</h1>
      </div>

      <div className="max-w-md mx-auto px-6 py-8 bg-gray-50 rounded-t-3xl -mt-6">
        <button onClick={() => router.push('/dashboard')}
          className="mb-6 px-4 py-2 rounded-xl text-blue-600 font-bold text-sm"
          style={{backgroundColor: '#E8EDFF'}}>
          ← Back
        </button>

        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Your Account Details</h2>
          <p className="text-blue-600 text-xl font-bold mt-2">{user.fullName}</p>
          <p className="text-gray-500 text-sm mt-1">{user.currency} · {user.balance?.toFixed(2)}</p>

          {qrCode && (
            <div className="my-6 flex justify-center">
              <img src={qrCode} alt="QR Code" className="w-48 h-48"/>
            </div>
          )}

          <p className="text-gray-500 text-sm mb-2">Account Number</p>
          <p className="text-4xl font-bold text-gray-900 tracking-wider mb-6">
            {user.accountNumber}
          </p>

          <button
            onClick={handleShare}
            className="w-full h-14 rounded-xl text-white font-bold text-lg"
            style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
            📤 Share Account Details
          </button>
        </div>
      </div>
    </div>
  )
}