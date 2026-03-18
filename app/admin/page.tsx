'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { collection, getDocs, doc, updateDoc, setDoc, getDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { useRouter } from 'next/navigation'

export default function AdminPage() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [addMoneyAmount, setAddMoneyAmount] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [spendingLimit, setSpendingLimit] = useState('')
  const [showModal, setShowModal] = useState('')
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (!userDoc.data()?.isAdmin) { router.push('/dashboard'); return }
      loadUsers()
    })
    return () => unsubscribe()
  }, [])

  const loadUsers = async () => {
    const docs = await getDocs(collection(db, 'users'))
    setUsers(docs.docs.map(d => d.data()))
    setLoading(false)
  }

  const updateStatus = async (uid: string, status: string) => {
    await updateDoc(doc(db, 'users', uid), { status })
    loadUsers()
  }

  const addMoney = async () => {
    if (!selectedUser || !addMoneyAmount) return
    const amount = parseFloat(addMoneyAmount)
    const newBalance = selectedUser.balance + amount
    await updateDoc(doc(db, 'users', selectedUser.uid), { balance: newBalance })
    const { addDoc } = await import('firebase/firestore')
    await addDoc(collection(db, 'users', selectedUser.uid, 'transactions'), {
      type: 'credit',
      amount,
      note: 'Admin deposit',
      counterparty: 'Profholdings Admin',
      timestamp: Date.now()
    })
    setShowModal('')
    setAddMoneyAmount('')
    loadUsers()
    alert(`Added ${amount} to ${selectedUser.fullName}`)
  }

  const issueCard = async () => {
    if (!selectedUser || !spendingLimit) return
    const cardNumber = Math.floor(Math.random() * 9000000000000000 + 1000000000000000).toString()
    const cvv = Math.floor(Math.random() * 900 + 100).toString()
    await setDoc(doc(db, 'users', selectedUser.uid, 'card', 'virtualCard'), {
      cardNumber,
      cvv,
      expiry: '12/28',
      cardHolder: selectedUser.fullName,
      status: 'active',
      spendingLimit: parseFloat(spendingLimit),
      amountSpent: 0
    })
    setShowModal('')
    setSpendingLimit('')
    alert(`Card issued to ${selectedUser.fullName}!`)
  }

  const updateCardStatus = async (uid: string, status: string) => {
    await updateDoc(doc(db, 'users', uid, 'card', 'virtualCard'), { status })
    alert(`Card ${status}!`)
  }

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600'
      case 'frozen': return 'text-blue-600'
      case 'blocked': return 'text-orange-600'
      case 'banned': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{background: 'linear-gradient(135deg, #1A1A2E, #4361EE)'}}>
      <div className="text-white text-xl">Loading...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="px-6 py-4 flex justify-between items-center"
        style={{background: 'linear-gradient(135deg, #1A1A2E, #4361EE)'}}>
        <h1 className="text-xl font-bold text-white">🏦 Admin Panel</h1>
        <button onClick={handleLogout}
          className="px-4 py-2 rounded-xl text-white text-sm font-bold"
          style={{backgroundColor: 'rgba(255,255,255,0.2)'}}>
          Logout
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <p className="text-gray-500 text-sm mb-4">{users.length} users registered</p>

        <div className="space-y-4">
          {users.map((user) => (
            <div key={user.uid} className="bg-white rounded-2xl p-5 shadow-sm">
              {/* User Info */}
              <div className="mb-4">
                <h2 className="text-lg font-bold text-gray-900">{user.fullName}</h2>
                <p className="text-gray-500 text-sm">{user.email}</p>
                <p className="text-gray-500 text-sm">Account: {user.accountNumber}</p>
                <p className="text-blue-600 font-bold text-sm">
                  Balance: {user.currency} {user.balance?.toFixed(2)}
                </p>
                <p className={`font-bold text-sm ${getStatusColor(user.status)}`}>
                  Status: {user.status}
                </p>
              </div>

              {/* Account Actions */}
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button onClick={() => updateStatus(user.uid, 'blocked')}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#FF6B00'}}>
                  Block
                </button>
                <button onClick={() => updateStatus(user.uid, 'frozen')}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#0077CC'}}>
                  Freeze
                </button>
                <button onClick={() => updateStatus(user.uid, 'banned')}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#CC0000'}}>
                  Ban
                </button>
                <button onClick={() => updateStatus(user.uid, 'active')}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#00AA00'}}>
                  Activate
                </button>
              </div>

              {/* Money & Card Actions */}
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button
                  onClick={() => { setSelectedUser(user); setShowModal('addMoney') }}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#4361EE'}}>
                  Add Money
                </button>
                <button
                  onClick={() => { setSelectedUser(user); setShowModal('issueCard') }}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#1A1A2E'}}>
                  Issue Card
                </button>
              </div>

              {/* Card Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => updateCardStatus(user.uid, 'frozen')}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#0077CC'}}>
                  Freeze Card
                </button>
                <button onClick={() => updateCardStatus(user.uid, 'blocked')}
                  className="py-2 rounded-xl text-white text-xs font-bold"
                  style={{backgroundColor: '#CC0000'}}>
                  Block Card
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Money Modal */}
      {showModal === 'addMoney' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              Add Money to {selectedUser?.fullName}
            </h2>
            <input
              type="number"
              value={addMoneyAmount}
              onChange={(e) => setAddMoneyAmount(e.target.value)}
              placeholder="Enter amount"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"/>
            <button onClick={addMoney}
              className="w-full h-14 rounded-xl text-white font-bold mb-2"
              style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
              Add Money
            </button>
            <button onClick={() => setShowModal('')}
              className="w-full h-12 rounded-xl text-gray-600 font-bold border border-gray-200">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Issue Card Modal */}
      {showModal === 'issueCard' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              Issue Card to {selectedUser?.fullName}
            </h2>
            <input
              type="number"
              value={spendingLimit}
              onChange={(e) => setSpendingLimit(e.target.value)}
              placeholder="Enter spending limit"
              className="w-full h-14 px-4 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"/>
            <button onClick={issueCard}
              className="w-full h-14 rounded-xl text-white font-bold mb-2"
              style={{background: 'linear-gradient(135deg, #1A1A2E, #4361EE)'}}>
              Issue Card
            </button>
            <button onClick={() => setShowModal('')}
              className="w-full h-12 rounded-xl text-gray-600 font-bold border border-gray-200">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}