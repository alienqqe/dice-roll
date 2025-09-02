'use client'
import React, { useEffect, useState } from 'react'
import { Navbar, NavbarBrand, NavbarText } from 'reactstrap'
import { useRoll } from '../zustand/store'
import { apiFetch } from './AuthForm'
import { Button } from 'react-bootstrap'
import { useRouter } from 'next/navigation'

interface UserType {
  username?: string
}

function NavbarComponent() {
  const balance = useRoll((state) => state.balance)
  const setBalance = useRoll((state) => state.setBalance)
  const [user, setUser] = useState<UserType>({})
  const router = useRouter()
  const [isLoading, setLoading] = useState(true)
  const accessToken = useRoll((state) => state.accessToken)

  useEffect(() => {
    const fetchUserAndBalance = async () => {
      try {
        setLoading(true)
        const resUser = await apiFetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/me`
        )
        const userData = await resUser.json()
        setUser(userData)

        const resBalance = await apiFetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/getBalance`
        )
        const balanceData = await resBalance.json()
        setBalance(balanceData.balance)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchUserAndBalance()
  }, [accessToken, setBalance])

  useEffect(() => {
    console.log('Updated user:', user)
  }, [user])

  const handleLogOut = async (e: React.MouseEvent) => {
    e.preventDefault()

    if (confirm('Do you want to log out?')) {
      try {
        await apiFetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/logout`)
        router.push('/login')
      } catch (err) {
        console.error('Logout failed', err)
      }
    }
  }
  useEffect(() => {
    if (!isLoading && !user.username) {
      router.push('/login')
    }
  }, [isLoading, user, router])

  return (
    <>
      <Navbar color='dark' dark>
        <NavbarBrand href='/'>BancoCasino</NavbarBrand>
        {isLoading ? (
          <NavbarText>Loading...</NavbarText>
        ) : (
          <div className='flex-column'>
            <NavbarText>{user.username} </NavbarText>
            <NavbarText>{`Balance: ${balance}`} </NavbarText>
            <NavbarText>
              <Button className='m-2' variant='primary' onClick={handleLogOut}>
                Logout
              </Button>
            </NavbarText>
          </div>
        )}
      </Navbar>
    </>
  )
}

export default NavbarComponent
