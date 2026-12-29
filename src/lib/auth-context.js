import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

// Approved contributors (and admins) may post; everyone else is sent to log in.
export const canPost = (profile) => profile?.status === 'approved'
export const isAdmin = (profile) => profile?.status === 'approved' && profile.role === 'admin'
