import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../services/api'

const ResetPassword = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [validToken, setValidToken] = useState(null)

  useEffect(() => {
    const verify = async () => {
      if (!token) { setValidToken(false); return }
      try {
        const res = await api.get(`/auth/verify-token/${token}`)
        setValidToken(res.data.valid)
      } catch {
        setValidToken(false)
      }
    }
    verify()
  }, [token])

 const handleSubmit = async (e) => {
    e.preventDefault()
    
    // ✅ Validation alignée avec le backend
    if (password !== confirmPassword) { 
        setError('Les mots de passe ne correspondent pas')
        return 
    }
    if (password.length < 8) { 
        setError('Minimum 8 caractères requis')
        return 
    }
    if (!/[A-Z]/.test(password)) {
        setError('Doit contenir au moins une majuscule')
        return
    }
    if (!/[a-z]/.test(password)) {
        setError('Doit contenir au moins une minuscule')
        return
    }
    if (!/[0-9]/.test(password)) {
        setError('Doit contenir au moins un chiffre')
        return
    }

    setLoading(true)
    setError('')
    try {
        const response = await api.post('/auth/reset-password', { 
            token, 
            nouveau_mot_de_passe: password 
        })
        console.log('Réponse:', response.data)
        setSuccess(true)
        setTimeout(() => navigate('/login', { state: { message: 'Mot de passe mis à jour' } }), 3000)
    } catch (err) {
        console.error('Erreur détaillée:', err.response?.data)
        setError(err.response?.data?.detail || 'Erreur lors de la réinitialisation')
    } finally {
        setLoading(false)
    }
}

  if (validToken === false) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Lien invalide</h2>
          <p className="text-gray-600 mb-6">Ce lien a expiré ou n'est pas valide. Veuillez en demander un nouveau.</p>
          <button onClick={() => navigate('/forgot-password')} className="bg-primary-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-700 transition-colors">
            Demander un nouveau lien
          </button>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Succès !</h2>
          <p className="text-gray-600">Votre mot de passe a été réinitialisé. Redirection...</p>
        </div>
      </div>
    )
  }

  if (validToken === null) {
    return <div className="min-h-screen bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center"><div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin"></div></div>
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Nouveau mot de passe</h1>
          <p className="text-gray-500 mt-2 text-sm">Définissez votre nouveau mot de passe sécurisé</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Nouveau mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirmer le mot de passe</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:bg-gray-50"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !password || !confirmPassword}
            className="w-full bg-primary-600 text-white py-2.5 rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Réinitialisation...' : 'Réinitialiser'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ResetPassword