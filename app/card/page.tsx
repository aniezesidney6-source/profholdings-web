'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore'
import { useRouter } from 'next/navigation'

export default function CardPage() {
  const [user, setUser] = useState<any>(null)
  const [card, setCard] = useState<any>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [showCVV, setShowCVV] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) {
        setUser({ ...userDoc.data(), uid: firebaseUser.uid })
        loadCard(firebaseUser.uid)
      }
    })
    return () => unsubscribe()
  }, [])

  const loadCard = async (uid: string) => {
    const cardDoc = await getDoc(doc(db, 'users', uid, 'card', 'virtualCard'))
    if (cardDoc.exists()) {
      setCard(cardDoc.data())
      loadCardTransactions(uid)
    }
  }

  const loadCardTransactions = async (uid: string) => {
    try {
      const q = query(
        collection(db, 'users', uid, 'cardTransactions'),
        orderBy('timestamp', 'desc')
      )
      const docs = await getDocs(q)
      setTransactions(docs.docs.map(d => d.data()))
    } catch (err) {
      setTransactions([])
    }
  }

  const formatCardNumber = (num: string) => {
    return num?.match(/.{1,4}/g)?.join(' ') || '**** **** **** ****'
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#00FF88'
      case 'frozen': return '#4CC9F0'
      case 'blocked': return '#EF4444'
      default: return '#888888'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="h-40 flex flex-col items-center justify-center"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="text-4xl mb-2">💳</div>
        <h1 className="text-2xl font-bold text-white">My Card</h1>
      </div>

      <div className="max-w-md mx-auto px-6 py-8 bg-gray-50 rounded-t-3xl -mt-6">
        <button onClick={() => router.push('/dashboard')}
          className="mb-6 px-4 py-2 rounded-xl text-blue-600 font-bold text-sm"
          style={{backgroundColor: '#E8EDFF'}}>
          ← Back
        </button>

        {!card ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
            <div className="text-5xl mb-4">💳</div>
            <p className="text-gray-500">No card issued yet.</p>
            <p className="text-gray-400 text-sm mt-1">Contact admin to request a card.</p>
          </div>
        ) : (
          <>
            {/* Virtual Card */}
            <div className="rounded-2xl p-6 mb-6 shadow-lg"
              style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)', minHeight: '200px'}}>
              <div className="flex justify-between items-center mb-4">
                <span className="text-white font-bold text-sm tracking-widest">PROFHOLDINGS</span>
                <span className="text-xs font-bold px-2 py-1 rounded-full"
                  style={{backgroundColor: 'rgba(0,0,0,0.2)', color: getStatusColor(card.status)}}>
                  {card.status?.toUpperCase()}
                </span>
              </div>

              <div className="border-t border-white border-opacity-30 my-3"/>

              <p className="text-white text-xl font-bold tracking-widest mb-4">
                {formatCardNumber(card.cardNumber)}
              </p>

              <div className="flex justify-between items-end">
                <div>
                  <p className="text-blue-200 text-xs">CARD HOLDER</p>
                  <p className="text-white font-bold text-sm">{card.cardHolder}</p>
                </div>
                <div className="text-right mr-6">
                  <p className="text-blue-200 text-xs">EXPIRES</p>
                  <p className="text-white font-bold text-sm">{card.expiry}</p>
                </div>
                <div>
                  <p className="text-blue-200 text-xs">CVV</p>
                  <div className="flex items-center gap-1">
                    <p className="text-white font-bold text-sm">
                      {showCVV ? card.cvv : '***'}
                    </p>
                    <button onClick={() => setShowCVV(!showCVV)}
                      className="text-blue-200 text-xs ml-1">
                      {showCVV ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Details */}
            <div className="bg-white rounded-2xl p-6 shadow-sm mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">💳 Card Details</h2>
              {[
                { label: 'Card Type', value: 'Virtual Credit Card' },
                { label: 'Spending Limit', value: card.spendingLimit?.toFixed(2) },
                { label: 'Amount Spent', value: card.amountSpent?.toFixed(2) },
                { label: 'Status', value: card.status?.toUpperCase() },
              ].map((item) => (
                <div key={item.label} className="flex justify-between py-3 border-b border-gray-100 last:border-0">
                  <span className="text-gray-500 text-sm">{item.label}</span>
                  <span className="font-bold text-gray-900 text-sm">{item.value}</span>
                </div>
              ))}
            </div>

            {/* Card Transactions */}
            <h3 className="text-lg font-bold text-gray-900 mb-3">Card Transactions</h3>
            {transactions.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-gray-500 shadow-sm">
                No card transactions yet
              </div>
            ) : (
              <div className="space-y-3 pb-8">
                {transactions.map((tx, i) => (
                  <div key={i} className="bg-white rounded-2xl p-4 flex justify-between shadow-sm">
                    <div>
                      <p className="font-bold text-gray-900">{tx.counterparty}</p>
                      <p className="text-gray-500 text-sm">{tx.note || 'No note'}</p>
                    </div>
                    <span className={`font-bold ${tx.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                      {tx.type === 'credit' ? '+' : '-'}{tx.amount?.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}