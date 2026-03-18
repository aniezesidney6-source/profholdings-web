'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { collection, query, orderBy, getDocs } from 'firebase/firestore'
import { useRouter } from 'next/navigation'

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const q = query(
        collection(db, 'users', firebaseUser.uid, 'transactions'),
        orderBy('timestamp', 'desc')
      )
      const docs = await getDocs(q)
      setTransactions(docs.docs.map(d => d.data()))
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('en-US', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
      <div className="text-white text-xl">Loading...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="h-40 flex flex-col items-center justify-center"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="text-4xl mb-2">📋</div>
        <h1 className="text-2xl font-bold text-white">Transaction History</h1>
      </div>

      <div className="max-w-md mx-auto px-6 py-8 bg-gray-50 rounded-t-3xl -mt-6">
        <button onClick={() => router.push('/dashboard')}
          className="mb-6 px-4 py-2 rounded-xl text-blue-600 font-bold text-sm"
          style={{backgroundColor: '#E8EDFF'}}>
          ← Back
        </button>

        {transactions.length === 0 && (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-500">
            No transactions yet
          </div>
        )}

        <div className="space-y-3">
          {transactions.map((tx, i) => (
            <div key={i}
              onClick={() => setSelected(tx)}
              className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm cursor-pointer hover:shadow-md transition-shadow">
              <div>
                <p className="font-bold text-gray-900">{tx.counterparty}</p>
                <p className="text-gray-500 text-sm">{tx.note || 'No note'}</p>
                <p className="text-gray-400 text-xs mt-1">{formatDate(tx.timestamp)}</p>
              </div>
              <span className={`font-bold text-lg ${tx.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                {tx.type === 'credit' ? '+' : '-'}{tx.amount?.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50"
          onClick={() => setSelected(null)}>
          <div className="bg-white rounded-t-3xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-2">{selected.type === 'credit' ? '📥' : '📤'}</div>
              <p className={`font-bold text-lg ${selected.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                {selected.type === 'credit' ? 'Money Received' : 'Money Sent'}
              </p>
              <p className={`text-4xl font-bold mt-2 ${selected.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                {selected.type === 'credit' ? '+' : '-'}{selected.amount?.toFixed(2)}
              </p>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Bank', value: selected.bankName || 'Profholdings' },
                { label: 'From', value: selected.type === 'credit' ? selected.counterparty : 'You' },
                { label: 'To', value: selected.type === 'credit' ? 'You' : selected.counterparty },
                { label: 'Date', value: formatDate(selected.timestamp) },
                { label: 'Note', value: selected.note || 'No note' },
                { label: 'Type', value: selected.type === 'credit' ? 'Credit' : 'Debit' },
              ].map((item) => (
                <div key={item.label} className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500 text-sm">{item.label}</span>
                  <span className="font-bold text-gray-900 text-sm">{item.value}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setSelected(null)}
              className="w-full h-14 rounded-xl text-white font-bold text-lg mt-6"
              style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}