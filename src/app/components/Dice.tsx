'use client'
import React, { useState } from 'react'
import { useRoll } from '../zustand/store'

const Dice = ({ label }: { label: string }) => {
  const myScore = useRoll((state) => state.myScore)
  const enemyScore = useRoll((state) => state.enemyScore)
  return (
    <div className='d-flex flex-column'>
      <h4>{label === 'My score' ? myScore : enemyScore}</h4>
      <p className='mt-3'>{label}</p>
    </div>
  )
}

export default Dice
