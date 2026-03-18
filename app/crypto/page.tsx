'use client'
import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc, collection, getDocs, setDoc } from 'firebase/firestore'
import { useRouter } from 'next/navigation'

const CRYPTO_ICONS: Record<string, string> = {
  bitcoin: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png',
  ethereum: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
  solana: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
  tether: 'https://assets.coingecko.com/coins/images/325/small/Tether.png',
}

export default function CryptoPage() {
  const [user, setUser] = useState<any>(null)
  const [cryptoAssets, setCryptoAssets] = useState<any[]>([])
  const [holdings, setHoldings] = useState<Record<string, number>>({})
  const [totalValue, setTotalValue] = useState(0)
  const [loading, setLoading] = useState(true)
  const [swapModal, setSwapModal] = useState(false)
  const [selectedCrypto, setSelectedCrypto] = useState<any>(null)
  const [swapAmount, setSwapAmount] = useState('')
  const [swapping, setSwapping] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) { router.push('/'); return }
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) {
        setUser({ ...userDoc.data(), uid: firebaseUser.uid })
        loadHoldings(firebaseUser.uid)
      }
    })
    return () => unsubscribe()
  }, [])

  const loadHoldings = async (uid: string) => {
    const cryptoDocs = await getDocs(collection(db, 'users', uid, 'crypto'))
    const holdingsMap: Record<string, number> = {}
    cryptoDocs.docs.forEach(d => {
      holdingsMap[d.data().cryptoId] = d.data().amount
    })
    setHoldings(holdingsMap)
    fetchPrices(holdingsMap)
  }

  const fetchPrices = async (holdingsMap: Record<string, number>) => {
    try {
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,tether&vs_currencies=usd&include_24hr_change=true'
      )
      const data = await res.json()

      const assets = [
        { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', price: data.bitcoin?.usd || 0, change: data.bitcoin?.usd_24h_change || 0 },
        { id: 'ethereum', name: 'Ethereum', symbol: 'ETH', price: data.ethereum?.usd || 0, change: data.ethereum?.usd_24h_change || 0 },
        { id: 'solana', name: 'Solana', symbol: 'SOL', price: data.solana?.usd || 0, change: data.solana?.usd_24h_change || 0 },
        { id: 'tether', name: 'USDT', symbol: 'USDT', price: data.tether?.usd || 0, change: data.tether?.usd_24h_change || 0 },
      ]

      setCryptoAssets(assets)

      const total = assets.reduce((sum, asset) => {
        return sum + (asset.price * (holdingsMap[asset.id] || 0))
      }, 0)
      setTotalValue(total)
      setLoading(false)
    } catch (err) {
      setLoading(false)
    }
  }

  const handleSwap = async () => {
    if (!selectedCrypto || !swapAmount) return
    setSwapping(true)

    const amount = parseFloat(swapAmount)
    if (amount <= 0 || amount > user.balance) {
      alert('Invalid amount or insufficient balance')
      setSwapping(false)
      return
    }

    const cryptoAmount = amount / selectedCrypto.price
    const newBalance = user.balance - amount
    const existing = holdings[selectedCrypto.id] || 0
    const newAmount = existing + cryptoAmount

    try {
      const { updateDoc } = await import('firebase/firestore')
      await updateDoc(doc(db, 'users', user.uid), { balance: newBalance })

      await setDoc(doc(db, 'users', user.uid, 'crypto', selectedCrypto.id), {
        cryptoId: selectedCrypto.id,
        name: selectedCrypto.name,
        amount: newAmount
      })

      const { addDoc } = await import('firebase/firestore')
      await addDoc(collection(db, 'users', user.uid, 'transactions'), {
        type: 'debit',
        amount,
        note: `Swapped to ${selectedCrypto.name}`,
        counterparty: 'Crypto Swap',
        timestamp: Date.now()
      })

      setUser({ ...user, balance: newBalance })
      setHoldings({ ...holdings, [selectedCrypto.id]: newAmount })
      setSwapModal(false)
      setSwapAmount('')
      alert(`Successfully swapped ${amount} to ${cryptoAmount.toFixed(6)} ${selectedCrypto.symbol}!`)
    } catch (err) {
      alert('Swap failed!')
    } finally {
      setSwapping(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
      <div className="text-white text-xl">Loading prices...</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="pb-8 pt-8 px-6"
        style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-4xl mb-2" style={{color: '#F7931A'}}>₿</div>
          <h1 className="text-2xl font-bold text-white">Crypto Portfolio</h1>
          <p className="text-blue-100 text-sm mt-1">Live ✓</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 -mt-4">
        {/* Portfolio Value */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 text-center">
          <p className="text-gray-500 text-sm">Total Portfolio Value</p>
          <h2 className="text-4xl font-bold text-gray-900 mt-1">
            ${new Intl.NumberFormat('en-US').format(totalValue)}
          </h2>
          <p className="text-gray-500 text-sm mt-2">
            Available: {user?.currency} {user?.balance?.toFixed(2)}
          </p>
        </div>

        <div className="flex gap-3 mb-6">
          <button onClick={() => router.push('/dashboard')}
            className="px-4 py-2 rounded-xl text-blue-600 font-bold text-sm"
            style={{backgroundColor: '#E8EDFF'}}>
            ← Back
          </button>
          <button
            onClick={() => setSwapModal(true)}
            className="flex-1 h-12 rounded-xl text-white font-bold"
            style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
            💱 Swap Currency to Crypto
          </button>
        </div>

        {/* Live Prices */}
        <h3 className="text-lg font-bold text-gray-900 mb-3">Live Prices</h3>
        <div className="space-y-3 pb-8">
          {cryptoAssets.map((asset) => (
            <div key={asset.id} className="bg-white rounded-2xl p-4 flex items-center shadow-sm">
              <img
                src={CRYPTO_ICONS[asset.id]}
                alt={asset.name}
                className="w-12 h-12 rounded-full mr-3"/>
              <div className="flex-1">
                <p className="font-bold text-gray-900">{asset.name}</p>
                <p className="text-gray-500 text-sm">
                  {asset.symbol}
                  {holdings[asset.id] ? ` · ${holdings[asset.id].toFixed(6)}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">
                  ${new Intl.NumberFormat('en-US').format(asset.price)}
                </p>
                <p className={`text-sm font-bold ${asset.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {asset.change >= 0 ? '+' : ''}{asset.change.toFixed(2)}%
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Swap Modal */}
      {swapModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50"
          onClick={() => setSwapModal(false)}>
          <div className="bg-white rounded-t-3xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Select Crypto</h2>

            {!selectedCrypto ? (
              <div className="space-y-3 mb-4">
                {cryptoAssets.map((asset) => (
                  <button key={asset.id}
                    onClick={() => setSelectedCrypto(asset)}
                    className="w-full flex items-center p-3 rounded-xl border border-gray-200 hover:border-blue-500">
                    <img src={CRYPTO_ICONS[asset.id]} alt={asset.name} className="w-10 h-10 rounded-full mr-3"/>
                    <div className="text-left">
                      <p className="font-bold text-gray-900">{asset.name}</p>
                      <p className="text-gray-500 text-sm">${new Intl.NumberFormat('en-US').format(asset.price)}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mb-4">
                <p className="text-gray-500 text-sm mb-2">
                  Swapping to <strong>{selectedCrypto.name}</strong>
                </p>
                <p className="text-gray-500 text-sm mb-4">
                  Available: {user?.currency} {user?.balance?.toFixed(2)}
                </p>
                <input
                  type="number"
                  value={swapAmount}
                  onChange={(e) => setSwapAmount(e.target.value)}
                  placeholder={`Enter amount in ${user?.currency}`}
                  className="w-full h-14 px-4 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"/>
                <button
                  onClick={handleSwap}
                  disabled={swapping}
                  className="w-full h-14 rounded-xl text-white font-bold"
                  style={{background: 'linear-gradient(135deg, #4361EE, #4CC9F0)'}}>
                  {swapping ? 'Swapping...' : 'Confirm Swap'}
                </button>
                <button
                  onClick={() => setSelectedCrypto(null)}
                  className="w-full h-12 rounded-xl text-blue-600 font-bold mt-2"
                  style={{backgroundColor: '#E8EDFF'}}>
                  Back
                </button>
              </div>
            )}

            <button onClick={() => { setSwapModal(false); setSelectedCrypto(null) }}
              className="w-full h-12 rounded-xl text-gray-600 font-bold border border-gray-200">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}