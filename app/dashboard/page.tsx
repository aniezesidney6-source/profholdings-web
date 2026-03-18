'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) {
        router.push('/')
        return
      }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) {
        setUser(userDoc.data())
        loadTransactions(firebaseUser.uid)
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  const loadTransactions = async (uid: string) => {
    const q = query(
      collection(db, 'users', uid, 'transactions'),
      orderBy('timestamp', 'desc'),
      limit(5)
    )
    const docs = await getDocs(q)
    setTransactions(docs.docs.map(d => d.data()))
  }

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/')
  }

  const getCurrencySymbol = (currency: string) => {
    if (currency?.includes('USD')) return '$'
    if (currency?.includes('EUR')) return '€'
    if (currency?.includes('GBP')) return '£'
    if (currency?.includes('NGN')) return '₦'
    return currency?.split(' ')[0] || ''
  }

  const formatBalance = (balance: number) => {
    return new Intl.NumberFormat('en-US').format(balance)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
      <div className="text-white text-xl">Loading...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Gradient Header */}
      <div className="pb-16 pt-8 px-6"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="max-w-2xl mx-auto">
          <p className="text-blue-100 text-sm">Good day,</p>
          <h1 className="text-2xl font-bold text-white mt-1">{user?.fullName}</h1>
          <p className="text-blue-100 text-sm mt-1">{user?.accountType}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 -mt-8">
        {/* Balance Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <p className="text-gray-500 text-sm">Total Balance</p>
          <h2 className="text-4xl font-bold text-gray-900 mt-1">
            {getCurrencySymbol(user?.currency)}{formatBalance(user?.balance || 0)}
          </h2>
          <div className="border-t border-gray-100 mt-4 pt-4">
            <p className="text-gray-500 text-sm">Account No: {user?.accountNumber}</p>
          </div>
        </div>

        {/* Quick Actions */}
        <h3 className="text-lg font-bold text-gray-900 mb-3">Quick Actions</h3>
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { icon: '💸', label: 'Send', href: '/send' },
            { icon: '📥', label: 'Receive', href: '/receive' },
            { icon: '📋', label: 'History', href: '/transactions' },
            { icon: '👤', label: 'Profile', href: '/profile' },
          ].map((action) => (
            <a key={action.label} href={action.href}
              className="bg-white rounded-2xl p-4 flex flex-col items-center shadow-sm hover:shadow-md transition-shadow">
              <span className="text-2xl mb-1">{action.icon}</span>
              <span className="text-xs font-bold text-gray-800">{action.label}</span>
            </a>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { icon: '₿', label: 'Crypto', href: '/crypto', color: '#F7931A' },
            { icon: '💳', label: 'My Card', href: '/card' },
            { icon: '📊', label: 'Analytics', href: '#' },
            { icon: '🚪', label: 'Logout', href: '#', onClick: handleLogout, color: '#EF4444' },
          ].map((action) => (
            <button key={action.label}
              onClick={action.onClick || (() => action.href !== '#' && router.push(action.href))}
              className="bg-white rounded-2xl p-4 flex flex-col items-center shadow-sm hover:shadow-md transition-shadow w-full">
              <span className="text-2xl mb-1" style={{color: action.color}}>{action.icon}</span>
              <span className="text-xs font-bold" style={{color: action.color || '#1A1A2E'}}>{action.label}</span>
            </button>
          ))}
        </div>

        {/* Recent Transactions */}
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-gray-900">Recent Transactions</h3>
          <a href="/transactions" className="text-blue-600 text-sm font-bold">See all</a>
        </div>

        <div className="space-y-3 pb-8">
          {transactions.length === 0 && (
            <div className="bg-white rounded-2xl p-6 text-center text-gray-500">
              No transactions yet
            </div>
          )}
          {transactions.map((tx, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm">
              <div>
                <p className="font-bold text-gray-900">{tx.counterparty}</p>
                <p className="text-gray-500 text-sm">{tx.note || 'No note'}</p>
              </div>
              <span className={`font-bold text-lg ${tx.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                {tx.type === 'credit' ? '+' : '-'}{tx.amount?.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}