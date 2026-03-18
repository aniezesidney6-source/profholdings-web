'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc, getDocs, collection, query, where, writeBatch } from 'firebase/firestore'
import { useRouter } from 'next/navigation'

export default function SendMoneyPage() {
  const [user, setUser] = useState<any>(null)
  const [bankName, setBankName] = useState('')
  const [receiverAccount, setReceiverAccount] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) setUser({ ...userDoc.data(), uid: firebaseUser.uid })
    })
    return () => unsubscribe()
  }, [])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    const amountNum = parseFloat(amount)

    if (!bankName || !receiverAccount || !amount) {
      setError('Please fill in all fields')
      setLoading(false)
      return
    }

    if (amountNum <= 0) {
      setError('Please enter a valid amount')
      setLoading(false)
      return
    }

    if (amountNum > user.balance) {
      setError('Insufficient balance')
      setLoading(false)
      return
    }

    try {
      // Find receiver
      const receiverQuery = query(
        collection(db, 'users'),
        where('accountNumber', '==', receiverAccount)
      )
      const receiverDocs = await getDocs(receiverQuery)

      if (receiverDocs.empty) {
        setError('Account not found')
        setLoading(false)
        return
      }

      const receiverDoc = receiverDocs.docs[0]
      const receiverData = receiverDoc.data()

      if (receiverData.uid === user.uid) {
        setError('Cannot send to your own account')
        setLoading(false)
        return
      }

      if (receiverData.status === 'banned') {
        setError('Receiver account is not active')
        setLoading(false)
        return
      }

      const batch = writeBatch(db)
      const timestamp = Date.now()

      // Update balances
      batch.update(doc(db, 'users', user.uid), {
        balance: user.balance - amountNum
      })
      batch.update(doc(db, 'users', receiverData.uid), {
        balance: receiverData.balance + amountNum
      })

      await batch.commit()

      // Save transactions
      const { addDoc } = await import('firebase/firestore')
      await addDoc(collection(db, 'users', user.uid, 'transactions'), {
        type: 'debit',
        amount: amountNum,
        note,
        counterparty: receiverData.fullName,
        bankName,
        timestamp
      })

      await addDoc(collection(db, 'users', receiverData.uid, 'transactions'), {
        type: 'credit',
        amount: amountNum,
        note,
        counterparty: user.fullName,
        bankName,
        timestamp
      })

      setSuccess(`Successfully sent ${amountNum.toFixed(2)} to ${receiverData.fullName}!`)
      setBankName('')
      setReceiverAccount('')
      setAmount('')
      setNote('')

      // Update local balance
      setUser({ ...user, balance: user.balance - amountNum })

    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="h-40 flex flex-col items-center justify-center"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="text-4xl mb-2">💸</div>
        <h1 className="text-2xl font-bold text-white">Send Money</h1>
      </div>

      {/* Form */}
      <div className="max-w-md mx-auto px-6 py-8 bg-gray-50 rounded-t-3xl -mt-6">
        <button onClick={() => router.push('/dashboard')}
          className="mb-6 px-4 py-2 rounded-xl text-blue-600 font-bold text-sm"
          style={{backgroundColor: '#E8EDFF'}}>
          ← Back
        </button>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 text-sm">{success}</div>}

        {user && (
          <div className="bg-blue-50 p-3 rounded-xl mb-6 text-sm text-blue-700">
            Available Balance: <strong>{user.currency} {user.balance?.toFixed(2)}</strong>
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Bank Name</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Enter bank name"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Account Number</label>
            <input
              type="text"
              value={receiverAccount}
              onChange={(e) => setReceiverAccount(e.target.value)}
              placeholder="Enter account number"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Amount</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required/>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-800 block mb-2">Note (Optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What's this for?"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 rounded-xl text-white font-bold text-lg"
            style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
            {loading ? 'Sending...' : 'Send Money'}
          </button>

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="w-full h-14 rounded-xl font-bold text-lg text-blue-600"
            style={{backgroundColor: '#E8EDFF'}}>
            Cancel
          </button>
        </form>
      </div>
    </div>
  )
}