'use client'
import React, { useState } from 'react'
import Dice from './Dice'
import { Button } from 'reactstrap'
import { useRoll } from '../zustand/store'
import { apiFetch } from './AuthForm'

const RollDice = () => {
  const setMyScore = useRoll((state) => state.setMyScore)
  const setEnemyScore = useRoll((state) => state.setEnemyScore)
  const setBalance = useRoll((state) => state.setBalance)
  const balance = useRoll((state) => state.balance)
  const [bet, setBet] = useState<number | undefined>(1)
  const [message, setMessage] = useState('')

  const handleRoll = async (e: React.FormEvent) => {
    e.preventDefault()
    if (bet === undefined) {
      return
    }

    const myRoll = Math.floor(Math.random() * 9) + 1
    const enemyRoll = Math.floor(Math.random() * 9) + 1
    console.log(myRoll, enemyRoll)

    setMyScore(myRoll)
    setEnemyScore(enemyRoll)

    let newBalance = balance

    if (myRoll > enemyRoll) {
      newBalance = balance + bet

      setMessage('You won!')
    } else if (enemyRoll > myRoll) {
      newBalance = balance - bet

      setMessage('You lost :(')
    } else {
      setMessage('Draw!')
    }

    try {
      const res = await apiFetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/changeBalance`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newBalance }),
        }
      )

      if (!res.ok) throw new Error('Failed to update balance')

      const data = await res.json()
      console.log('Data', data)
      setBalance(data.balance)
    } catch (err: any) {
      console.error(err)
      setMessage('Error updating balance')
    }
  }

  const handleBetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value

    if (value === '') {
      setBet(undefined) // or whatever default you want when empty
      return
    }

    const newNumber = Number.parseInt(value)
    if (newNumber > 0) {
      setBet(newNumber)
    }
  }

  return (
    <div
      className='d-flex align-items-center justify-content-center flex-column'
      style={{ width: '25vw' }}
    >
      <div className='d-flex align-items-center justify-content-between gap-5 ms-1 '>
        <Dice label='My score' />
        <Dice label='Enemy score' />
      </div>

      <Button
        className='mt-5'
        color='primary'
        disabled={bet === undefined ? true : false}
        onClick={handleRoll}
      >
        Roll Dice
      </Button>

      <div className='d-flex align-items-center justify-content-center flex-column mt-4'>
        <p>Your bet</p>
        <input
          type='number'
          value={bet ?? ''}
          onChange={handleBetChange}
          style={{ maxWidth: '30%' }}
        />
        <p
          className={`${
            message === 'You won!'
              ? 'text-success'
              : message === 'You lost :('
              ? 'text-danger'
              : 'text-secondary'
          } mt-4`}
        >
          {message}
        </p>
      </div>
    </div>
  )
}

export default RollDice
