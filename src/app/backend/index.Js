import express from 'express'
import jwt from 'jsonwebtoken'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'

const app = express()
dotenv.config()
app.use(express.json())
app.use(cookieParser())
app.use(
  cors({
    origin: 'http://localhost:3000',
    credentials: true,
  })
)

console.log(process.env.SUPABASE_URL)

const supabase = createClient(process.env.SUPABASE_URL, process.env.API_KEY)

const JWT_SECRET = process.env.JWT_SECRET
const REFRESH_SECRET = process.env.REFRESH_SECRET

app.post('/api/register', async (req, res) => {
  const token = req.cookies.refreshToken
  if (token) {
    await fetch(`${process.env.BACKEND_URL}/api/logout`)
  }
  const { username, password } = req.body

  const hashed = await bcrypt.hash(password, 10)

  const { data: userData, error: userDataError } = await supabase
    .from('users')
    .select('*')
    .eq('username', username)

  console.log('Users', userData)

  if (userData.length > 0) {
    return res
      .status(400)
      .json({ message: 'User with that username is already registered' })
  }

  const { data, error } = await supabase
    .from('users')
    .insert([{ username, password: hashed }])
    .select()

  if (error) return res.status(400).json(error)

  res.json({ user: data[0] })
})

app.post('/api/login', async (req, res) => {
  const existingToken = req.cookies.refreshToken

  if (existingToken) {
    try {
      const payload = jwt.verify(existingToken, REFRESH_SECRET)

      await supabase
        .from('users')
        .update({ refresh_token: null })
        .eq('id', payload.id)

      res.clearCookie('refreshToken')
      res.clearCookie('accessToken')
    } catch (err) {
      res.clearCookie('refreshToken')
      res.clearCookie('accessToken')
    }
  }

  const { username, password } = req.body

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username)
    .single()

  if (error || !user) return res.status(401).json({ message: 'Invalid creds' })

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return res.status(401).json({ message: 'Invalid creds' })

  // issue tokens
  const accessToken = jwt.sign(
    { id: user.id, username: user.username },
    JWT_SECRET,
    {
      expiresIn: '15m',
    }
  )
  const refreshToken = jwt.sign(
    { id: user.id, username: user.username },
    REFRESH_SECRET,
    {
      expiresIn: '7d',
    }
  )

  await supabase
    .from('users')
    .update({
      refresh_token: refreshToken,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: false,
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000,
  })

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: false,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })

  res.json({ accessToken })
})

app.post('/api/refresh', async (req, res) => {
  const token = req.cookies.refreshToken
  if (!token) return res.sendStatus(401)

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('refresh_token', token)
    .single()

  if (error || !user) return res.sendStatus(403).json(error)

  jwt.verify(token, REFRESH_SECRET, (err) => {
    if (err) return res.json({ error: { message: err.message } })

    const newAccessToken = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      {
        expiresIn: '15m',
      }
    )
    res.json({ accessToken: newAccessToken })
  })
})

app.get('/api/logout', async (req, res) => {
  const token = req.cookies.refreshToken

  if (token) {
    await supabase
      .from('users')
      .update({ refresh_token: null })
      .eq('refresh_token', token)
  }

  res.clearCookie('refreshToken')
  res.json({ message: 'Logged out' })
})

app.get('/api/me', authenticateToken, async (req, res) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, username')
    .eq('id', req.user.id)
    .single()

  if (error) return res.status(400).json(error)
  res.json(data)
})

app.put('/api/changeBalance', authenticateToken, async (req, res) => {
  try {
    const { newBalance } = req.body
    const { username } = req.user

    const { data, updateError } = await supabase
      .from('users')
      .update({
        balance: newBalance,
      })
      .eq('username', username)
      .select()

    if (updateError) return res.status(400).json(updateError)
    res.json({ message: 'Balance changed successfully', balance: newBalance })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})

app.get('/api/getBalance', authenticateToken, async (req, res) => {
  try {
    const { username } = req.user

    const { data: data, error: error } = await supabase
      .from('users')
      .select('balance')
      .eq('username', username)
      .single()

    console.log('Data', data)
    console.log('username', username)
    console.log('User', req.user)

    if (error) {
      console.error(error)
      return res.status(500).json({ message: 'Database error' })
    }

    if (!data) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.json({ balance: data.balance })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})

// =============== MIDDLEWARE =================
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]
  if (!token) return res.sendStatus(401)

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403)
    req.user = user
    next()
  })
}

// =============== START =================
app.listen(5000, () => console.log('Server running on http://localhost:5000'))
