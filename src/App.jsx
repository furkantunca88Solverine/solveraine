import { useEffect, useRef, useState } from 'react'
import {
  FilesetResolver,
  FaceLandmarker,
  HandLandmarker,
} from '@mediapipe/tasks-vision'
import { supabase } from './supabase'
import './App.css'
import cover from './assets/solveraine-cover.webp'

const palettes = {
  lipstick: [
    { name: 'Rose Nude', color: '#b76e79' },
    { name: 'Classic Red', color: '#a61932' },
    { name: 'Soft Pink', color: '#d9879b' },
    { name: 'Berry', color: '#792c4b' },
    { name: 'Caramel', color: '#a45e45' },
    { name: 'Wine', color: '#5c1834' },
    { name: 'Coral', color: '#d66b59' },
    { name: 'Mauve', color: '#986477' },
  ],
  foundation: [
    { name: 'Porcelain', color: '#f1d5c2' },
    { name: 'Ivory', color: '#e8c3a5' },
    { name: 'Light Beige', color: '#dcb18e' },
    { name: 'Natural Beige', color: '#c99770' },
    { name: 'Warm Sand', color: '#b9825b' },
    { name: 'Honey', color: '#a66e48' },
    { name: 'Caramel', color: '#89583e' },
    { name: 'Deep Mocha', color: '#68412f' },
  ],
  blush: [
    { name: 'Baby Pink', color: '#e98b9d' },
    { name: 'Peach', color: '#e99b7b' },
    { name: 'Rose', color: '#c76c7c' },
    { name: 'Coral', color: '#e47765' },
    { name: 'Berry', color: '#a94e68' },
    { name: 'Bronze', color: '#bd7959' },
  ],
  eyeshadow: [
    { name: 'Champagne', color: '#c9a77e' },
    { name: 'Soft Brown', color: '#96705a' },
    { name: 'Rose Gold', color: '#b87980' },
    { name: 'Mauve', color: '#916477' },
    { name: 'Smoky', color: '#51454a' },
    { name: 'Golden', color: '#c49a45' },
  ],
  eyeliner: [
    { name: 'Black', color: '#171414' },
    { name: 'Brown', color: '#493027' },
    { name: 'Navy', color: '#26364c' },
    { name: 'Plum', color: '#563044' },
  ],
  mascara: [
    { name: 'Black', color: '#171414' },
    { name: 'Brown', color: '#493027' },
    { name: 'Blue Black', color: '#26364c' },
  ],
  brows: [
    { name: 'Soft Brown', color: '#76513d' },
    { name: 'Dark Brown', color: '#493027' },
    { name: 'Black', color: '#28211e' },
    { name: 'Taupe', color: '#9a806d' },
  ],
  nails: [
    { name: 'Milky Pink', color: '#e8b9bc' },
    { name: 'Classic Red', color: '#b3263d' },
    { name: 'Nude', color: '#c99a83' },
    { name: 'Burgundy', color: '#641f36' },
    { name: 'French White', color: '#f4eee4' },
    { name: 'Lavender', color: '#a99abf' },
    { name: 'Chocolate', color: '#684437' },
    { name: 'Black', color: '#211e20' },
  ],
}

const effectNames = {
  lipstick: 'Ruj',
  foundation: 'Fondöten',
  blush: 'Allık',
  eyeshadow: 'Göz farı',
  eyeliner: 'Eyeliner',
  mascara: 'Maskara',
  brows: 'Kaş',
  nails: 'Oje',
}

const faceOval = [
  10, 338, 297, 332, 284, 251, 389, 356, 454,
  323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132,
  93, 234, 127, 162, 21, 54, 103, 67, 109,
]

const outerLip = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409,
  291, 375, 321, 405, 314, 17, 84, 181, 91, 146,
]

const innerLip = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415,
  308, 324, 318, 402, 317, 14, 87, 178, 88, 95,
]

const leftEye = [33, 160, 158, 133, 153, 144]
const rightEye = [362, 385, 387, 263, 373, 380]

const leftBrow = [70, 63, 105, 66, 107]
const rightBrow = [336, 296, 334, 293, 300]

function drawPath(ctx, indexes, landmarks, width, height) {
  indexes.forEach((index, position) => {
    const point = landmarks[index]
    const x = point.x * width
    const y = point.y * height

    if (position === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })

  ctx.closePath()
}

function drawStroke(ctx, indexes, landmarks, width, height) {
  indexes.forEach((index, position) => {
    const point = landmarks[index]
    const x = point.x * width
    const y = point.y * height

    if (position === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
}
function drawUpperEyelid(ctx, upperIndexes, browIndexes, landmarks, width, height) {
  const upperPoints = upperIndexes.map((index) => landmarks[index])
  const browPoints = browIndexes.map((index) => landmarks[index])

  const eyeCenter = {
    x: upperPoints.reduce((sum, point) => sum + point.x, 0) / upperPoints.length,
    y: upperPoints.reduce((sum, point) => sum + point.y, 0) / upperPoints.length,
  }

  const browCenter = {
    x: browPoints.reduce((sum, point) => sum + point.x, 0) / browPoints.length,
    y: browPoints.reduce((sum, point) => sum + point.y, 0) / browPoints.length,
  }

  let dx = browCenter.x - eyeCenter.x
  let dy = browCenter.y - eyeCenter.y
  const length = Math.hypot(dx, dy) || 1

  dx /= length
  dy /= length

  const outer = landmarks[upperIndexes[0]]
  const inner = landmarks[upperIndexes[upperIndexes.length - 1]]

  const eyeWidth = Math.hypot(
    (inner.x - outer.x) * width,
    (inner.y - outer.y) * height
  )

  const offset = eyeWidth * 0.20

  ctx.beginPath()

  upperPoints.forEach((point, index) => {
    const x = point.x * width
    const y = point.y * height

    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })

  for (let i = upperPoints.length - 1; i >= 0; i--) {
    const point = upperPoints[i]

    ctx.lineTo(
      point.x * width + dx * offset,
      point.y * height + dy * offset
    )
  }

  ctx.closePath()
  ctx.fill()
}
function hexToRgb(hex) {
  const value = hex.replace('#', '')

  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  }
}

function rgbToHsl(r, g, b) {
  r /= 255
  g /= 255
  b /= 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min

  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))

    switch (max) {
      case r:
        h = ((g - b) / delta) % 6
        break
      case g:
        h = (b - r) / delta + 2
        break
      default:
        h = (r - g) / delta + 4
    }

    h *= 60

    if (h < 0) h += 360
  }

  return { h, s, l }
}

function hslToRgb(h, s, l) {
  const chroma = (1 - Math.abs(2 * l - 1)) * s
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - chroma / 2

  let r = 0
  let g = 0
  let b = 0

  if (h < 60) [r, g, b] = [chroma, x, 0]
  else if (h < 120) [r, g, b] = [x, chroma, 0]
  else if (h < 180) [r, g, b] = [0, chroma, x]
  else if (h < 240) [r, g, b] = [0, x, chroma]
  else if (h < 300) [r, g, b] = [x, 0, chroma]
  else [r, g, b] = [chroma, 0, x]

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  }
}

function tintImage(imageData, maskData, color, intensity, effect) {
  const rgb = hexToRgb(color)
  const pixels = imageData.data
  const mask = maskData.data

  const strengths = {
    lipstick: 0.78,
    foundation: 0.30,
    blush: 0.48,
    eyeshadow: 0.58,
    eyeliner: 0.90,
    mascara: 0.90,
    brows: 0.72,
    nails: 0.88,
  }

  const strength = (intensity / 100) * strengths[effect]

  const lipstickColor =
    effect === 'lipstick' ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = mask[i + 3] / 255

    if (alpha <= 0) continue

    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]

    const blend = Math.min(1, strength * alpha)

    if (effect === 'lipstick') {
      const original = rgbToHsl(r, g, b)

      let hueDifference = lipstickColor.h - original.h

      if (hueDifference > 180) hueDifference -= 360
      if (hueDifference < -180) hueDifference += 360

      const hue =
        (original.h + hueDifference * blend + 360) % 360

      const saturation = Math.min(
        1,
        original.s * (1 - blend) + lipstickColor.s * blend
      )

      const result = hslToRgb(hue, saturation, original.l)

      pixels[i] = result.r
      pixels[i + 1] = result.g
      pixels[i + 2] = result.b

      continue
    }

    const brightness =
      (r * 0.299 + g * 0.587 + b * 0.114) / 255

    const naturalLight = 0.72 + brightness * 0.28

    pixels[i] = Math.min(
      255,
      r * (1 - blend) + rgb.r * naturalLight * blend
    )

    pixels[i + 1] = Math.min(
      255,
      g * (1 - blend) + rgb.g * naturalLight * blend
    )

    pixels[i + 2] = Math.min(
      255,
      b * (1 - blend) + rgb.b * naturalLight * blend
    )
  }

  return imageData
}

function drawEffectMask(ctx, effect, landmarks, hands, width, height) {
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#ffffff'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (effect === 'lipstick') {
    ctx.beginPath()
    drawPath(ctx, outerLip, landmarks, width, height)
    drawPath(ctx, innerLip, landmarks, width, height)
    ctx.fill('evenodd')
  }

  if (effect === 'foundation') {
    ctx.beginPath()
    drawPath(ctx, faceOval, landmarks, width, height)
    ctx.fill()

    ctx.globalCompositeOperation = 'destination-out'

    ctx.beginPath()
    drawPath(ctx, leftEye, landmarks, width, height)
    ctx.fill()

    ctx.beginPath()
    drawPath(ctx, rightEye, landmarks, width, height)
    ctx.fill()

    ctx.beginPath()
    drawPath(ctx, outerLip, landmarks, width, height)
    ctx.fill()

    ctx.globalCompositeOperation = 'source-over'
  }

  if (effect === 'blush') {
    const cheeks = [50, 280]

    cheeks.forEach((index) => {
      const point = landmarks[index]

      ctx.beginPath()
      ctx.ellipse(
        point.x * width,
        point.y * height,
        width * 0.052,
        height * 0.032,
        0,
        0,
        Math.PI * 2
      )
      ctx.fill()
    })
  }

  // GÖZ FARI: Yalnızca üst göz kapağı
  if (effect === 'eyeshadow') {
    drawUpperEyelid(
      ctx,
      [33, 160, 158, 133],
      leftBrow,
      landmarks,
      width,
      height
    )

    drawUpperEyelid(
      ctx,
      [263, 387, 385, 362],
      rightBrow,
      landmarks,
      width,
      height
    )
  }

  // EYELINER: Alt kirpik çizgisinin hemen altı
  if (effect === 'eyeliner') {
    const lowerEyes = [
      [144, 153, 133],
      [263, 380, 373, 362],
    ]

    lowerEyes.forEach((eye) => {
      ctx.beginPath()

      eye.forEach((index, position) => {
        const point = landmarks[index]
        const x = point.x * width
        const y = point.y * height + height * 0.002

        if (position === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })

      ctx.lineWidth = Math.max(2, width * 0.0025)
      ctx.stroke()
    })
  }

  // MASKARA: Göz içine değil, kirpik çizgilerine
  if (effect === 'mascara') {
    const lashGroups = [
      {
        upper: [33, 160, 158, 133],
        lower: [144, 153, 133],
        brow: leftBrow,
      },
      {
        upper: [263, 387, 385, 362],
        lower: [263, 380, 373, 362],
        brow: rightBrow,
      },
    ]

    lashGroups.forEach((group) => {
      const browCenter = group.brow.reduce(
        (sum, index) => ({
          x: sum.x + landmarks[index].x,
          y: sum.y + landmarks[index].y,
        }),
        { x: 0, y: 0 }
      )

      browCenter.x /= group.brow.length
      browCenter.y /= group.brow.length

      const eyeCenter = group.upper.reduce(
        (sum, index) => ({
          x: sum.x + landmarks[index].x,
          y: sum.y + landmarks[index].y,
        }),
        { x: 0, y: 0 }
      )

      eyeCenter.x /= group.upper.length
      eyeCenter.y /= group.upper.length

      let dx = browCenter.x - eyeCenter.x
      let dy = browCenter.y - eyeCenter.y

      const directionLength = Math.hypot(dx, dy) || 1
      dx /= directionLength
      dy /= directionLength

      // Üst kirpik dipleri
      ctx.beginPath()
      drawStroke(ctx, group.upper, landmarks, width, height)
      ctx.lineWidth = Math.max(3, width * 0.0035)
      ctx.stroke()

      // Üst kirpik uçları
      group.upper.forEach((index, position) => {
        if (position === 0 || position === group.upper.length - 1) return

        const point = landmarks[index]

        const x1 = point.x * width
        const y1 = point.y * height

        const length = width * 0.009

        ctx.beginPath()
        ctx.moveTo(x1, y1)

        ctx.lineTo(
          x1 + dx * length,
          y1 + dy * length
        )

        ctx.lineWidth = Math.max(1.5, width * 0.0018)
        ctx.stroke()
      })

      // Alt kirpik dipleri
      ctx.beginPath()
      drawStroke(ctx, group.lower, landmarks, width, height)
      ctx.lineWidth = Math.max(1.5, width * 0.0018)
      ctx.stroke()
    })
  }

  if (effect === 'brows') {
    ;[leftBrow, rightBrow].forEach((brow) => {
      ctx.beginPath()
      drawStroke(ctx, brow, landmarks, width, height)
      ctx.lineWidth = Math.max(4, width * 0.006)
      ctx.stroke()
    })
  }

  if (effect === 'nails' && hands?.length) {
    hands.forEach((hand) => {
      const fingerPairs = [
        [4, 3],
        [8, 7],
        [12, 11],
        [16, 15],
        [20, 19],
      ]

      fingerPairs.forEach(([tipIndex, jointIndex]) => {
        const tip = hand[tipIndex]
        const joint = hand[jointIndex]

        const x = (tip.x * 0.78 + joint.x * 0.22) * width
        const y = (tip.y * 0.78 + joint.y * 0.22) * height

        const fingerLength = Math.hypot(
          (tip.x - joint.x) * width,
          (tip.y - joint.y) * height
        )

        const radius = Math.max(3, fingerLength * 0.75)

        ctx.beginPath()
        ctx.ellipse(
          x,
          y,
          radius * 0.72,
          radius * 1.15,
          Math.atan2(
            (tip.y - joint.y) * height,
            (tip.x - joint.x) * width
          ),
          0,
          Math.PI * 2
        )
        ctx.fill()
      })
    })
  }
}

function App() {
  const [isPremium, setIsPremium] = useState(false)
  const [entitlementLoading, setEntitlementLoading] = useState(false)
  const [photo, setPhoto] = useState(null)
  const [mode, setMode] = useState('lipstick')

  const [settings, setSettings] = useState(() => {
    const initial = {}

    Object.keys(palettes).forEach((key) => {
      initial[key] = {
        color: palettes[key][0].color,
        name: palettes[key][0].name,
        intensity:
          key === 'lipstick' ? 52 : key === 'foundation' ? 45 : 55,
        enabled: key === 'lipstick',
      }
    })

    return initial
  })

  const [landmarks, setLandmarks] = useState(null)
  const [hands, setHands] = useState([])
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [showOriginal, setShowOriginal] = useState(false)

  const [compareMode, setCompareMode] = useState(false)
  const [comparePosition, setComparePosition] = useState(50)

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('solveraine-favorites') || '[]'
      )
    } catch {
      return []
    }
  })
  const [userId, setUserId] = useState(null)

  const [profile, setProfile] = useState(null)

  const [authMode, setAuthMode] = useState('login')
  const [accountPassword, setAccountPassword] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authMessage, setAuthMessage] = useState('')

  const [accountOpen, setAccountOpen] = useState(false)
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [catalogCategory, setCatalogCategory] = useState(null)
  const [accountName, setAccountName] = useState('')
  const [accountEmail, setAccountEmail] = useState('')

  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')

  const imageRef = useRef(null)
  const canvasRef = useRef(null)
  const faceLandmarkerRef = useRef(null)
  const handLandmarkerRef = useRef(null)
  const videoRef = useRef(null)
  const cameraStreamRef = useRef(null)

 useEffect(() => {
  let cancelled = false

  async function loadAccountData() {
    if (!userId) {
      setIsPremium(false)
      setEntitlementLoading(false)
      return
    }

    setEntitlementLoading(true)

    try {
      // 1. Kullanıcının Premium durumunu kontrol et
      const { data: entitlement, error: entitlementError } =
        await supabase
          .from('user_entitlements')
          .select('is_premium, premium_until')
          .eq('user_id', userId)
          .maybeSingle()

      if (entitlementError) throw entitlementError

      const premiumActive = Boolean(
        entitlement?.is_premium &&
        (
          !entitlement.premium_until ||
          new Date(entitlement.premium_until).getTime() > Date.now()
        )
      )

      if (cancelled) return

      setIsPremium(premiumActive)

      // 2. Hesaptaki favorileri getir
      const { data, error } = await supabase
        .from('favorites')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error

      if (cancelled) return

      const cloudLooks = (data || []).map(item => ({
        id: String(item.look_id),
        name: item.name,
        settings: item.settings,
        createdAt: item.created_at
          ? new Date(item.created_at).toLocaleDateString('tr-TR')
          : '',
      }))

      // 3. Cihazdaki eski favorileri hesaba aktar
      const localLooks = JSON.parse(
        localStorage.getItem('solveraine-favorites') || '[]'
      )

      const cloudIds = new Set(
        cloudLooks.map(look => String(look.id))
      )

      const localOnlyLooks = localLooks.filter(
        look => !cloudIds.has(String(look.id))
      )

      for (const look of localOnlyLooks) {
        const { error: migrationError } = await supabase.rpc(
          'save_favorite',
          {
            p_look_id: String(look.id),
            p_name: look.name,
            p_settings: look.settings,
          }
        )

        if (migrationError) {
          console.error('Favori aktarım hatası:', migrationError)

          if (
            migrationError.message?.includes(
              'FREE_FAVORITE_LIMIT_REACHED'
            )
          ) {
            break
          }
        }
      }

      // 4. Aktarım sonrası favorileri yeniden getir
      const { data: refreshedData, error: refreshError } =
        await supabase
          .from('favorites')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })

      if (refreshError) throw refreshError

      if (cancelled) return

      const refreshedCloudLooks = (refreshedData || []).map(item => ({
        id: String(item.look_id),
        name: item.name,
        settings: item.settings,
        createdAt: item.created_at
          ? new Date(item.created_at).toLocaleDateString('tr-TR')
          : '',
      }))

      const refreshedIds = new Set(
        refreshedCloudLooks.map(look => String(look.id))
      )

      const remainingLocalLooks = localLooks.filter(
        look => !refreshedIds.has(String(look.id))
      )

      const mergedLooks = [
        ...refreshedCloudLooks,
        ...remainingLocalLooks,
      ]

      setFavorites(
        premiumActive
          ? mergedLooks
          : mergedLooks.slice(0, 20)
      )

    } catch (error) {
      console.error('Hesap verileri yüklenemedi:', error)
      setStatus('Hesap bilgilerin yüklenirken bir sorun oluştu.')
    } finally {
      if (!cancelled) {
        setEntitlementLoading(false)
      }
    }
  }

  loadAccountData()

  return () => {
    cancelled = true
  }
}, [userId])

  useEffect(() => {
    localStorage.setItem(
      'solveraine-favorites',
      JSON.stringify(favorites)
    )
  }, [favorites])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user
      setUserId(user?.id || null)

      setProfile(
        user
          ? {
              name: user.user_metadata?.full_name || user.email,
              email: user.email,
            }
          : null
      )
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      setUserId(user?.id || null)

      setProfile(
        user
          ? {
              name: user.user_metadata?.full_name || user.email,
              email: user.email,
            }
          : null
      )
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current
          .getTracks()
          .forEach((track) => track.stop())
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo)
    }
  }, [photo])

  useEffect(() => {
    const canvas = canvasRef.current
    const image = imageRef.current

    if (!canvas || !image || !image.naturalWidth) return

    const width = image.naturalWidth
    const height = image.naturalHeight

    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, width, height)

    if (showOriginal) return

    const baseCanvas = document.createElement('canvas')
    baseCanvas.width = width
    baseCanvas.height = height

    const baseCtx = baseCanvas.getContext('2d')
    if (!baseCtx) return

    baseCtx.drawImage(image, 0, 0, width, height)

    let imageData = baseCtx.getImageData(0, 0, width, height)

    const activeEffects = Object.keys(settings).filter(
      (key) => settings[key].enabled && settings[key].intensity > 0
    )

    activeEffects.forEach((effect) => {
      if (effect === 'nails') {
        if (!hands.length) return
      } else if (!landmarks) {
        return
      }

      const maskCanvas = document.createElement('canvas')
      maskCanvas.width = width
      maskCanvas.height = height

      const maskCtx = maskCanvas.getContext('2d')
      if (!maskCtx) return

      drawEffectMask(
        maskCtx,
        effect,
        landmarks,
        hands,
        width,
        height
      )

      const softCanvas = document.createElement('canvas')
      softCanvas.width = width
      softCanvas.height = height

      const softCtx = softCanvas.getContext('2d')
      if (!softCtx) return

      softCtx.filter =
        effect === 'eyeliner' ||
        effect === 'mascara' ||
        effect === 'brows'
          ? 'blur(1px)'
          : effect === 'nails'
            ? 'blur(1px)'
            : 'blur(5px)'

      softCtx.drawImage(maskCanvas, 0, 0)

      const maskData = softCtx.getImageData(
        0,
        0,
        width,
        height
      )

      imageData = tintImage(
        imageData,
        maskData,
        settings[effect].color,
        settings[effect].intensity,
        effect
      )
    })

    baseCtx.putImageData(imageData, 0, 0)
    ctx.drawImage(baseCanvas, 0, 0)
  }, [photo, landmarks, hands, settings, showOriginal])

  function updateSetting(key, updates) {
    setSettings((current) => ({
      ...current,
      [key]: {
        ...current[key],
        ...updates,
      },
    }))
  }

  function handlePhotoUpload(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setStatus('Lütfen geçerli bir fotoğraf seç.')
      return
    }

    if (file.size > 12 * 1024 * 1024) {
      setStatus('Fotoğraf en fazla 12 MB olabilir.')
      return
    }

    setPhoto(URL.createObjectURL(file))
    setLandmarks(null)
    setHands([])
    setShowOriginal(false)
    setCompareMode(false)
    setStatus(
      'Fotoğrafın hazır. Algılama işlemini başlatabilirsin.'
    )

    event.target.value = ''
  }

  async function detectFaceAndHands() {
    if (!imageRef.current) return

    setLoading(true)
    setStatus('Yüz ve el algılama motorları hazırlanıyor...')

    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      )

      if (!faceLandmarkerRef.current) {
        const faceOptions = {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          },
          runningMode: 'IMAGE',
          numFaces: 1,
        }

        try {
          faceLandmarkerRef.current =
            await FaceLandmarker.createFromOptions(vision, {
              ...faceOptions,
              baseOptions: {
                ...faceOptions.baseOptions,
                delegate: 'GPU',
              },
            })
        } catch {
          faceLandmarkerRef.current =
            await FaceLandmarker.createFromOptions(
              vision,
              faceOptions
            )
        }
      }

      if (!handLandmarkerRef.current) {
        const handOptions = {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          },
          runningMode: 'IMAGE',
          numHands: 2,
        }

        try {
          handLandmarkerRef.current =
            await HandLandmarker.createFromOptions(vision, {
              ...handOptions,
              baseOptions: {
                ...handOptions.baseOptions,
                delegate: 'GPU',
              },
            })
        } catch {
          handLandmarkerRef.current =
            await HandLandmarker.createFromOptions(
              vision,
              handOptions
            )
        }
      }

      const faceResult =
        faceLandmarkerRef.current.detect(imageRef.current)

      const handResult =
        handLandmarkerRef.current.detect(imageRef.current)

      const detectedFace =
        faceResult.faceLandmarks?.[0] || null

      const detectedHands = handResult.landmarks || []

      setLandmarks(detectedFace)
      setHands(detectedHands)

      if (!detectedFace && !detectedHands.length) {
        setStatus(
          'Yüz veya el algılanamadı. Daha aydınlık ve net bir fotoğraf dene.'
        )
      } else if (detectedFace && detectedHands.length) {
        setStatus(
          'Yüzün ve ellerin algılandı! Denemeye başlayabilirsin.'
        )
      } else if (detectedFace) {
        setStatus(
          'Yüzün algılandı! Oje denemek için ellerinin de fotoğrafta görünmesi gerekiyor.'
        )
      } else {
        setStatus(
          'Ellerin algılandı! Oje rengini deneyebilirsin.'
        )
      }
    } catch (error) {
      console.error(error)
      setStatus(
        'Algılama sırasında bir sorun oluştu. İnternet bağlantını kontrol edip tekrar dene.'
      )
    } finally {
      setLoading(false)
    }
  }
   function removePhoto() {
    setPhoto(null)
    setLandmarks(null)
    setHands([])
    setStatus('')
    setShowOriginal(false)
    setCompareMode(false)
  }

  function resetEffects() {
    setSettings((current) => {
      const reset = {}

      Object.keys(current).forEach((key) => {
        reset[key] = {
          ...current[key],
          intensity:
            key === 'lipstick'
              ? 52
              : key === 'foundation'
                ? 45
                : 55,
          enabled: false,
        }
      })

      return reset
    })

    setStatus('Tüm makyaj efektleri sıfırlandı.')
  }console.log('SAVE FAVORITE FUNCTION SCOPE TEST')

  function saveResult() {
    const image = imageRef.current
    const canvas = canvasRef.current

    if (!image || !image.complete || !image.naturalWidth) {
      setStatus('Önce geçerli bir fotoğraf yüklemelisin.')
      return
    }

    const outputCanvas = document.createElement('canvas')
    outputCanvas.width = image.naturalWidth
    outputCanvas.height = image.naturalHeight

    const context = outputCanvas.getContext('2d')

    if (!context) {
      setStatus('Fotoğraf hazırlanamadı. Tekrar dene.')
      return
    }

    if (showOriginal || !canvas) {
      context.drawImage(image, 0, 0)
    } else {
      context.drawImage(canvas, 0, 0)
    }

    const imageUrl = outputCanvas.toDataURL('image/png')
    const link = document.createElement('a')

    link.href = imageUrl
    link.download = 'solveraine-makeup-look.png'

    document.body.appendChild(link)
    link.click()
    link.remove()

    setStatus('Görünümün başarıyla kaydedildi!')
  }

async function saveFavoriteLook() {
  const active = Object.keys(settings).filter(
    (key) => settings[key].enabled
  )

  if (!active.length) {
    setStatus('Önce en az bir makyaj efekti uygula.')
    return
  }

  if (entitlementLoading) {
    setStatus('Hesap bilgilerin yükleniyor, lütfen bekle.')
    return
  }

  const look = {
    id: Date.now(),
    name: `Görünüm ${favorites.length + 1}`,
    createdAt: new Date().toLocaleDateString('tr-TR'),
    settings: JSON.parse(JSON.stringify(settings)),
  }

  // Hesaba giriş yapmış kullanıcı
  if (userId) {
    const { error } = await supabase.rpc('save_favorite', {
      p_look_id: String(look.id),
      p_name: look.name,
      p_settings: look.settings,
    })

    if (error) {
      console.error('Favori kaydedilemedi:', error)

      if (
        error.message?.includes('FREE_FAVORITE_LIMIT_REACHED')
      ) {
        setStatus(
          'Ücretsiz favori sınırına ulaştın. Premium ile sınırsız favori kaydedebilirsin.'
        )
        setPremiumOpen(true)
        return
      }

      setStatus('Favori kaydedilemedi. Lütfen tekrar dene.')
      return
    }

    setFavorites((current) =>
      isPremium
        ? [look, ...current]
        : [look, ...current].slice(0, 20)
    )

    setStatus('Görünümün hesabına kaydedildi!')
    return
  }

  // Misafir kullanıcı
  if (favorites.length >= 20) {
    setStatus(
      'Ücretsiz favori sınırına ulaştın. Favorilerini kaydetmek için hesabına giriş yapabilirsin.'
    )
    return
  }

  setFavorites((current) => [look, ...current])
  setStatus('Görünümün favorilerine kaydedildi.')
}
 

function applyFavoriteLook(look) {
  console.log('Yüklenmek istenen favori:', look)

  if (!look || !look.settings || typeof look.settings !== 'object') {
    setStatus('Bu favori görünüm yüklenemedi.')
    return
  }

  setSettings((current) => {
    const updated = { ...current }

    Object.keys(current).forEach((key) => {
      const savedEffect = look.settings[key]

      if (savedEffect && typeof savedEffect === 'object') {
        updated[key] = {
          ...current[key],
          ...savedEffect,
        }
      }
    })

    return updated
  })

  setShowOriginal(false)
  setStatus(`${look.name} görünümü başarıyla yüklendi.`)
}
  async function deleteFavorite(id) {
    setFavorites((current) =>
      current.filter((look) => String(look.id) !== String(id))
    )

    if (userId) {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('look_id', String(id))

      if (error) {
        console.error('Favori buluttan silinemedi:', error)
        setStatus('Favori bu cihazdan silindi ancak buluttan silinemedi.')
        return
      }
    }

    setStatus('Favori görünümün silindi.')
  }
async function saveProfileName() {
  const newName = accountName.trim()

  if (!newName) {
    setAuthMessage('Lütfen geçerli bir isim gir.')
    return
  }

  setAuthLoading(true)
  setAuthMessage('')

  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: newName,
      },
    })

    if (error) throw error

    setProfile((current) => ({
      ...current,
      name: newName,
    }))

    setAccountName(newName)
    setAuthMessage('İsmin başarıyla güncellendi!')
    setStatus('Profil ismin güncellendi.')
  } catch (error) {
    console.error('Profil güncellenemedi:', error)
    setAuthMessage(error.message || 'İsim güncellenemedi.')
  } finally {
    setAuthLoading(false)
  }
}
  async function handleAccountSubmit(event) {
    event.preventDefault()

    setAuthLoading(true)
    setAuthMessage('')

    const email = accountEmail.trim()
    const password = accountPassword

    try {
      if (!email || !password) {
        setAuthMessage('E-posta ve şifre alanlarını doldur.')
        return
      }

      if (authMode === 'signup') {
        if (!accountName.trim()) {
          setAuthMessage('Lütfen adını da gir.')
          return
        }

        if (password.length < 6) {
          setAuthMessage('Şifren en az 6 karakter olmalı.')
          return
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: accountName.trim(),
            },
            emailRedirectTo: 'https://solveraine.pages.dev',
          },
        })

        if (error) throw error

        if (!data.session) {
          setAuthMessage(
            'Kayıt başarılı! E-posta adresine gönderdiğimiz doğrulama bağlantısına tıkla.'
          )
        } else {
          setAuthMessage('Hesabın oluşturuldu. Hoş geldin!')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

        setAccountOpen(false)
        setAccountPassword('')
        setAuthMessage('')
        setStatus('Solveraine hesabına başarıyla giriş yaptın.')
      }
    } catch (error) {
      setAuthMessage(
        error.message || 'Bir hata oluştu. Tekrar dene.'
      )
    } finally {
      setAuthLoading(false)
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setStatus('Çıkış yapılamadı: ' + error.message)
      return
    }

    setAccountOpen(false)
    setAccountPassword('')
    setAccountName('')
    setAccountEmail('')
    setStatus('Hesabından çıkış yaptın.')
  }

  async function openCamera() {
    setCameraError('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Tarayıcın kamera erişimini desteklemiyor. Fotoğraf yüklemeyi kullanabilirsin.'
      )
      setCameraOpen(true)
      return
    }

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false,
        })

      cameraStreamRef.current = stream
      setCameraOpen(true)

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
        }
      })
    } catch {
      setCameraError(
        'Kamera izni alınamadı. Tarayıcı ayarlarından kamera iznini kontrol et.'
      )
      setCameraOpen(true)
    }
  }

  function closeCamera() {
    if (cameraStreamRef.current) {
      cameraStreamRef.current
        .getTracks()
        .forEach((track) => track.stop())

      cameraStreamRef.current = null
    }

    setCameraOpen(false)
  }

  function captureCameraPhoto() {
    const video = videoRef.current

    if (!video || !video.videoWidth) {
      setCameraError(
        'Kamera henüz hazır değil. Birkaç saniye bekle.'
      )
      return
    }

    const capture = document.createElement('canvas')
    capture.width = video.videoWidth
    capture.height = video.videoHeight

    const context = capture.getContext('2d')

    if (!context) return

    context.translate(capture.width, 0)
    context.scale(-1, 1)
    context.drawImage(
      video,
      0,
      0,
      capture.width,
      capture.height
    )

    capture.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Fotoğraf çekilemedi. Tekrar dene.')
          return
        }

        setPhoto(URL.createObjectURL(blob))
        setLandmarks(null)
        setHands([])
        setShowOriginal(false)
        setCompareMode(false)

        closeCamera()

        setStatus(
          'Kamera fotoğrafın hazır. Yüzünü ve ellerini algılatabilirsin.'
        )
      },
      'image/jpeg',
      0.92
    )
  }

  const currentPalette = palettes[mode]
  const currentSetting = settings[mode]
const catalogProducts = {
  'Ruj Koleksiyonu': [
    {
      brand: 'Maybelline New York',
      name: 'Super Stay Matte Ink',
      detail: 'Uzun süre kalıcılık hedefleyen, yoğun renkli mat likit ruj.',
      shades: '30 renk seçeneği',
      url: 'https://www.maybelline.com/lip-makeup/lipstick/superstay-matte-ink-liquid-lipstick',
    },
    {
      brand: "L'Oréal Paris",
      name: 'Colour Riche Satin',
      detail: 'Nemlendirici içeriklerle zenginleştirilmiş saten bitişli ruj.',
      shades: '52 renk seçeneği',
      url: 'https://www.lorealparisusa.com/makeup/lip-color/lipstick/colour-riche-lipcolour',
    },
  ],

  'Fondöten': [
    {
      brand: 'Maybelline New York',
      name: 'Fit Me Matte + Poreless',
      detail: 'Doğal mat bitişli, orta kapatıcılığa sahip fondöten.',
      shades: '40 ton seçeneği',
      url: 'https://www.maybelline.com/face-makeup/foundation-makeup/fit-me-matte-poreless-foundation',
    },
    {
      brand: 'Maybelline New York',
      name: 'Fit Me Dewy + Smooth',
      detail: 'Aydınlık ve nemli bitişli, orta kapatıcılığa sahip fondöten.',
      shades: '20 ton seçeneği',
      url: 'https://www.maybelline.com/face-makeup/foundation-makeup/fit-me-dewy-smooth-foundation',
    },
  ],

  'Allık': [
    {
      brand: 'Maybelline New York',
      name: 'Fit Me Blush',
      detail: 'Doğal ve ışıltılı görünüm sunan toz allık.',
      shades: '10 renk seçeneği',
      url: 'https://www.maybelline.com/face-makeup/blush-and-bronzer/fit-me-blush',
    },
  ],

  'Göz Makyajı': [
    {
      brand: 'Maybelline New York',
      name: 'Lash Sensational Sky High',
      detail: 'Kirpiklere uzunluk ve hacim görünümü kazandırmayı hedefleyen maskara.',
      shades: '9 renk seçeneği',
      url: 'https://www.maybelline.com/eye-makeup/mascara/lash-sensational-sky-high-mascara',
    },
  ],

  'Oje Koleksiyonu': [],
}
  return (
    <main>
    {catalogCategory && (
  <section
    style={{
      minHeight: '100vh',
      padding: '80px 6%',
      background: '#f8f5ef',
    }}
  >
    <button
      onClick={() => setCatalogCategory(null)}
      style={{
        background: 'transparent',
        border: '1px solid #d8cbbd',
        padding: '12px 22px',
        cursor: 'pointer',
        borderRadius: 6,
      }}
    >
      ← Ana sayfaya dön
    </button>

    <p className="eyebrow" style={{ marginTop: 55 }}>
      SOLVERAINE BEAUTY CATALOG
    </p>

    <h1
      style={{
        fontFamily: 'Playfair Display, serif',
        fontSize: 48,
        color: '#352d27',
      }}
    >
      {catalogCategory}
    </h1>

    <div
  style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '24px',
    marginTop: '45px',
  }}
>
 {(catalogProducts[catalogCategory] || []).map((product, index) => (
  <article
    key={`${product.brand}-${product.name}-${index}`}
    style={{
      background: '#fff',
      padding: '18px',
      borderRadius: '16px',
      border: '1px solid #e8dfd5',
      overflow: 'hidden',
      transition: 'transform 0.25s ease, box-shadow 0.25s ease',
    }}
  >
    <div
      style={{
        width: '100%',
        aspectRatio: '4 / 3',
        background: '#f1ece5',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginBottom: '20px',
      }}
    >
      {product.image ? (
        <img
          src={product.image}
          alt={`${product.brand} ${product.name}`}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            padding: '12px',
            boxSizing: 'border-box',
          }}
        />
      ) : (
        <div
          style={{
            textAlign: 'center',
            color: '#a18b78',
            fontSize: '13px',
            letterSpacing: '1px',
          }}
        >
          <div style={{ fontSize: '30px', marginBottom: '8px' }}>
            ✦
          </div>
          ÜRÜN GÖRSELİ
        </div>
      )}
    </div>

    <p
      style={{
        color: '#a18b78',
        fontSize: '12px',
        letterSpacing: '1px',
        marginBottom: '8px',
      }}
    >
      {product.brand}
    </p>

    <h2
      style={{
        fontFamily: 'Playfair Display, serif',
        fontSize: '22px',
        color: '#352d27',
        margin: '0 0 12px',
      }}
    >
      {product.name}
    </h2>

    <p
      style={{
        color: '#82766b',
        lineHeight: 1.7,
        fontSize: '14px',
        minHeight: '65px',
      }}
    >
      {product.detail}
    </p>

    <p
      style={{
        color: '#66584d',
        fontSize: '13px',
        margin: '18px 0',
      }}
    >
      {product.shades}
    </p>

    <a
      href={product.url}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'inline-block',
        color: '#8b705c',
        textDecoration: 'none',
        fontSize: '13px',
        borderBottom: '1px solid #cbb9a8',
        paddingBottom: '5px',
      }}
    >
      Ürünü incele ↗
    </a>
  </article>
))}

  {(!catalogProducts[catalogCategory] ||
    catalogProducts[catalogCategory].length === 0) && (
    <p>Bu kategoride ürünler yakında eklenecek.</p>
  )}
</div>
  </section>
)}
    {!catalogCategory && (
  <>  
      <header className="navbar">
        <a className="logo" href="#">
          SOLVERAINE
        </a>

        <nav>
          <a href="#kesfet">Keşfet</a>
          <a href="#makyaj">Makyaj</a>
          <a href="#tirnak">Tırnak</a>
          <a href="#favoriler">Favoriler</a>
          <a href="#premium">Premium</a>
        </nav>

        <div className="nav-actions">
          {profile ? (
            <>
              <button
                className="login"
                onClick={() => {
                  setAccountName(profile.name)
                  setAccountEmail(profile.email)
                  setAccountOpen(true)
                }}
              >
                {profile.name}
              </button>

              <button className="signup" onClick={logout}>
                Çıkış
              </button>
            </>
          ) : (
            <>
              <button
                className="login"
                onClick={() => setAccountOpen(true)}
              >
                Giriş Yap
              </button>

              <button
                className="signup"
                onClick={() => setAccountOpen(true)}
              >
                Üye Ol
              </button>
            </>
          )}
        </div>
      </header>

      <section className="hero" id="kesfet">
        <img
          src={cover}
          alt="Solveraine güzellik koleksiyonu"
        />

        <div className="hero-overlay">
          <p className="eyebrow">BEAUTY WITHOUT LIMITS</p>

          <h1>
            Beauty is
            <br />
            your expression.
          </h1>

          <p className="hero-text">
            Kendini keşfet. Yeni renkler dene.
            Kendi güzellik anlayışını yarat.
          </p>

          <a className="hero-button" href="#try-on">
            Keşfetmeye Başla ↗
          </a>
        </div>

        <span className="hero-number">01 — SOLVERAINE</span>
      </section>

      <section className="tryon-section" id="try-on">
        <p className="eyebrow">YOUR PERSONAL BEAUTY STUDIO</p>

        <h2>
          It's time to try
          <br />
          something new.
        </h2>

        <p className="tryon-description">
          Fotoğrafını yükle, yeni tarzını keşfet.
        </p>

        <div
          className={`tryon-workspace ${photo ? 'has-photo' : ''}`}
        >
          <label
            className={`upload-box ${photo ? 'has-photo' : ''}`}
            htmlFor="photo-upload"
          >
            {photo ? (
              <div className="photo-stage">
                <img
                  ref={imageRef}
                  src={photo}
                  alt="Yüklediğin fotoğraf"
                  onLoad={() =>
                    setStatus(
                      'Fotoğraf hazır. Algılama işlemini başlatabilirsin.'
                    )
                  }
                />

                <canvas
                  ref={canvasRef}
                  className="lipstick-canvas"
                  style={
                    compareMode
                      ? {
                          clipPath: `inset(0 ${
                            100 - comparePosition
                          }% 0 0)`,
                        }
                      : undefined
                  }
                />
              </div>
            ) : (
              <>
                <span className="upload-icon">＋</span>
                <strong>Fotoğrafını yükle</strong>
                <span>JPG, PNG veya WEBP</span>
              </>
            )}
          </label>

          <input
            id="photo-upload"
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            hidden
          />

          {!photo && (
            <button
              className="change-photo"
              type="button"
              onClick={openCamera}
            >
              Kamerayla fotoğraf çek
            </button>
          )}

          {photo && (
            <div className="beauty-controls">
              <button
                className="detect-button"
                onClick={detectFaceAndHands}
                disabled={loading}
              >
                {loading
                  ? 'Algılanıyor...'
                  : 'Yüzümü ve ellerimi algıla'}
              </button>

              {(landmarks || hands.length > 0) && (
                <>
                  <div className="beauty-mode-switch">
                    {Object.keys(effectNames).map((key) => (
                      <button
                        key={key}
                        className={mode === key ? 'active' : ''}
                        onClick={() => setMode(key)}
                      >
                        {effectNames[key]}
                      </button>
                    ))}
                  </div>

                  <div className="lipstick-picker">
                    <div className="effect-heading">
                      <h3>{effectNames[mode]} dene</h3>

                      <p>
                        {mode === 'nails'
                          ? 'Ellerinin fotoğrafta görünmesi gerekiyor.'
                          : 'Rengini seç, yoğunluğunu kendine göre ayarla.'}
                      </p>
                    </div>

                    <button
                      className={`effect-toggle ${
                        currentSetting.enabled ? 'enabled' : ''
                      }`}
                      onClick={() =>
                        updateSetting(mode, {
                          enabled: !currentSetting.enabled,
                        })
                      }
                    >
                      {currentSetting.enabled
                        ? 'Efekt açık'
                        : 'Efekti uygula'}
                    </button>

                    <div className="color-palette">
                      {currentPalette.map((item) => (
                        <button
                          key={item.name}
                          className={`color-option ${
                            currentSetting.name === item.name
                              ? 'selected'
                              : ''
                          }`}
                          style={{ '--swatch': item.color }}
                          onClick={() =>
                            updateSetting(mode, {
                              color: item.color,
                              name: item.name,
                              enabled: true,
                            })
                          }
                          title={item.name}
                          aria-label={item.name}
                        />
                      ))}
                    </div>

                    <span className="selected-color">
                      {currentSetting.name}
                    </span>

                    <div className="intensity-control">
                      <label htmlFor="effect-intensity">
                        {effectNames[mode]} yoğunluğu
                      </label>

                      <div className="intensity-value">
                        %{currentSetting.intensity}
                      </div>

                      <input
                        id="effect-intensity"
                        type="range"
                        min="0"
                        max="100"
                        value={currentSetting.intensity}
                        onChange={(event) =>
                          updateSetting(mode, {
                            intensity: Number(event.target.value),
                            enabled: true,
                          })
                        }
                      />

                      <div className="intensity-labels">
                        <span>Doğal</span>
                        <span>Yoğun</span>
                      </div>
                    </div>

                    <div className="active-effects">
                      <p>Uygulanan efektler</p>

                      <div className="active-effect-list">
                        {Object.keys(effectNames)
                          .filter((key) => settings[key].enabled)
                          .map((key) => (
                            <button
                              key={key}
                              className="active-effect-chip"
                              onClick={() => setMode(key)}
                            >
                              {effectNames[key]} ×
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>

                  <div className="comparison-controls">
                    <button
                      className="change-photo"
                      onMouseDown={() => setShowOriginal(true)}
                      onMouseUp={() => setShowOriginal(false)}
                      onMouseLeave={() => setShowOriginal(false)}
                      onTouchStart={() => setShowOriginal(true)}
                      onTouchEnd={() => setShowOriginal(false)}
                    >
                      Öncesini görmek için basılı tut
                    </button>

                    <button
                      className="change-photo"
                      onClick={resetEffects}
                    >
                      Tüm efektleri sıfırla
                    </button>

                    <button
                      className="change-photo"
                      onClick={saveResult}
                    >
                      Görünümü indir ↓
                    </button>

                    <button
                      className="change-photo"
                      onClick={saveFavoriteLook}
                    >
                      ♡ Favorilere ekle
                    </button>

                    <button
                      className="change-photo"
                      onClick={() => {
                        setCompareMode((value) => !value)
                        setShowOriginal(false)
                      }}
                    >
                      {compareMode
                        ? 'Karşılaştırmayı kapat'
                        : 'Öncesi / sonrası karşılaştır'}
                    </button>

                    {compareMode && (
                      <div
                        style={{
                          width: '100%',
                          padding: '12px 0',
                        }}
                      >
                        <label htmlFor="compare-position">
                          Karşılaştırma çizgisi: %{comparePosition}
                        </label>

                        <input
                          id="compare-position"
                          type="range"
                          min="0"
                          max="100"
                          value={comparePosition}
                          onChange={(event) =>
                            setComparePosition(
                              Number(event.target.value)
                            )
                          }
                          style={{ width: '100%' }}
                        />

                        <p
                          style={{
                            fontSize: '12px',
                            opacity: 0.7,
                          }}
                        >
                          Çizgiyi hareket ettirerek orijinal
                          fotoğraf ile sonucu karşılaştır.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              <button
                className="change-photo"
                onClick={removePhoto}
              >
                Fotoğrafı değiştir
              </button>
            </div>
          )}
        </div>

        {status && (
          <p className="status-message">{status}</p>
        )}

        <p className="privacy-note">
          Fotoğrafın yüz ve el algılama işlemi için tarayıcında
          işlenir. Fotoğrafın sunucumuza gönderilmez.
        </p>
      </section>

      <section className="intro" id="favoriler">
        <p className="eyebrow">YOUR PERSONAL COLLECTION</p>

        <h2>Favori görünümlerin.</h2>
        <p
  style={{
    color: '#8c6c4a',
    fontSize: '14px',
    fontWeight: 600,
    margin: '15px 0 25px',
  }}
>
  {isPremium
    ? 'PREMIUM · Sınırsız favori'
    : `Ücretsiz plan · ${favorites.length}/20 favori`}
</p>

        <p>
          Beğendiğin renk kombinasyonlarını bu cihazda sakla
          ve daha sonra tekrar uygula.
        </p>

        {favorites.length === 0 ? (
          <p>
            Henüz favori görünümün yok. Makyajını oluşturup
            “Favorilere ekle” seçeneğini kullan.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              width: '100%',
            }}
          >
            {favorites.map((look) => (
              <article
                key={look.id}
                className="feature-card"
              >
                <span>{look.createdAt}</span>

                <h3>{look.name}</h3>

                <p>
                  {Object.keys(look.settings)
                    .filter(
                      (key) => look.settings[key].enabled
                    )
                    .map(
                      (key) =>
                        `${effectNames[key]}: ${look.settings[key].name}`
                    )
                    .join(' · ')}
                </p>

              <button
  type="button"
  className="change-photo"
  onClick={() => applyFavoriteLook(look)}
>
  Görünümü yükle
</button>

                <button
                  className="change-photo"
                  onClick={() => deleteFavorite(look.id)}
                >
                  Favorilerden çıkar
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="intro">
        <p className="eyebrow">YOUR STYLE. YOUR RULES.</p>

        <h2>
          Güzellik, senin
          <br />
          kurallarınla başlar.
        </h2>

        <p>
          Makyajını ve tırnak tasarımlarını dene.
          Farklı stilleri keşfet ve kendini özgürce ifade et.
        </p>
      </section>

      <section className="features">
        <article className="feature-card" id="makyaj">
          <span>01 / MAKEUP</span>
          <h3>Makyajını keşfet.</h3>
          <p>
            Ruj, fondöten, allık, far ve daha fazlasını
            fotoğrafında dene.
          </p>
          <a href="#try-on">Makyaj denemeye başla ↗</a>
        </article>

        <article className="feature-card" id="tirnak">
          <span>02 / NAIL STUDIO</span>
          <h3>Tırnaklarını tasarla.</h3>
          <p>
            Renkleri ve farklı tasarımları ellerinde gör.
          </p>
          <a href="#try-on">Oje denemeye başla ↗</a>
        </article>
      </section>
 <section
        className="intro"
        id="urunler"
        style={{ paddingTop: 65, paddingBottom: 65 }}
      >
        <p className="eyebrow">BEAUTY PRODUCT DISCOVERY</p>

        <h2>
          Discover your
          <br />
          next beauty favorite.
        </h2>

        <p>
          Tarzına ilham verecek güzellik ürünlerini
          ve farklı markaları keşfet.
        </p>

        <div
  style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: 18,
    marginTop: 35,
    textAlign: 'left',
  }}
>
  {[
    {
      number: '01',
      category: 'LIPSTICK',
      title: 'Ruj Koleksiyonu',
      description: 'Nude, pembe, kırmızı ve daha fazla renk.',
      symbol: '💄',
      target: 'Ruj Koleksiyonu',
    },
    {
      number: '02',
      category: 'FOUNDATION',
      title: 'Fondöten',
      description: 'Farklı tonları ve bitişleri keşfet.',
      symbol: '✨',
      target: 'Fondöten',
    },
    {
      number: '03',
      category: 'BLUSH',
      title: 'Allık',
      description: 'Görünümüne sıcaklık ve renk kat.',
      symbol: '🌸',
      target: 'Allık',
    },
    {
      number: '04',
      category: 'EYE MAKEUP',
      title: 'Göz Makyajı',
      description: 'Far, eyeliner ve maskara dünyası.',
      symbol: '👁️',
      target: 'Göz Makyajı',
    },
    {
      number: '05',
      category: 'NAIL BEAUTY',
      title: 'Oje Koleksiyonu',
      description: 'Tarzını tamamlayan renkleri keşfet.',
      symbol: '💅',
      target: 'Oje Koleksiyonu',
    },
  ].map((item) => (
    <a
  key={item.number}
  href="#katalog"
  onClick={(event) => {
    event.preventDefault()
    setCatalogCategory(item.target)
  }}
      style={{
        display: 'block',
        color: 'inherit',
        textDecoration: 'none',
        cursor: 'pointer',
      }}
    >
      <article
        className="feature-card"
        style={{
          padding: 25,
          background: '#fffdf9',
          border: '1px solid #eee7de',
          borderRadius: 10,
          height: '100%',
        }}
      >
        <span>{item.number} / {item.category}</span>

        <div
          style={{
            fontSize: 35,
            margin: '22px 0',
          }}
        >
          {item.symbol}
        </div>

        <h3>{item.title}</h3>

        <p>{item.description}</p>

        <span
          style={{
            display: 'inline-block',
            marginTop: 12,
            color: '#9b8060',
            fontSize: 12,
          }}
        >
          DENEYİMİ KEŞFET →
        </span>
      </article>
    </a>
  ))}
</div>

        <p
          style={{
            fontSize: 12,
            color: '#91877d',
            marginTop: 25,
          }}
        >
          Ürün keşif alanı geliştirme aşamasındadır.
        </p>
      </section>
      <section className="premium" id="premium">
        <p className="eyebrow">THE PREMIUM EXPERIENCE</p>

        <h2>
          Discover more.
          <br />
          Experience more.
        </h2>

        <p>Güzellik deneyiminde sınırları genişlet.</p>

        <button onClick={() => setPremiumOpen(true)}>
          Premium'u keşfet ↗
        </button>
      </section>

      <footer>
        <a className="logo" href="#">
          SOLVERAINE
        </a>

        <p>YOUR BEAUTY. YOUR EXPRESSION.</p>

        <span>© 2026 SOLVERAINE</span>
      </footer>
       {accountOpen && (
        <div
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setAccountOpen(false)
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15,12,12,.62)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <form
            onSubmit={handleAccountSubmit}
            style={{
              width: 'min(100%, 420px)',
              background: '#fffdf9',
              color: '#282323',
              padding: 28,
              borderRadius: 12,
              display: 'grid',
              gap: 14,
            }}
          >
            <button
              type="button"
              onClick={() => setAccountOpen(false)}
              style={{ justifySelf: 'end' }}
            >
              Kapat ×
            </button>

            <p className="eyebrow">SOLVERAINE ACCOUNT</p>

            {profile ? (
  <>
    <h2>Tekrar hoş geldin.</h2>

    <p style={{ fontSize: 14, lineHeight: 1.6 }}>
      {profile.email}
    </p>

    <label>
      Görünen adın
      <input
        value={accountName}
        onChange={(event) =>
          setAccountName(event.target.value)
        }
        maxLength={40}
        required
        style={{
          display: 'block',
          width: '100%',
          padding: 12,
          marginTop: 6,
        }}
      />
    </label>

    {authMessage && (
      <p
        role="status"
        style={{
          fontSize: 13,
          lineHeight: 1.5,
          color: '#8a5b45',
        }}
      >
        {authMessage}
      </p>
    )}

    <button
      type="button"
      className="signup"
      onClick={saveProfileName}
      disabled={authLoading}
    >
      {authLoading ? 'Kaydediliyor...' : 'İsmi Kaydet'}
    </button>

    <button
      type="button"
      className="signup"
      onClick={logout}
    >
      Çıkış Yap
    </button>
  </>
) : (
              <>
                <h2>
                  {authMode === 'signup'
                    ? 'Kendi alanını oluştur.'
                    : 'Seni tekrar görmek güzel.'}
                </h2>

                <p style={{ fontSize: 13, lineHeight: 1.6 }}>
                  {authMode === 'signup'
                    ? 'Solveraine dünyasına katıl ve kendi güzellik alanını oluştur.'
                    : 'Solveraine hesabına giriş yap.'}
                </p>

                {authMode === 'signup' && (
                  <label>
                    Adın
                    <input
                      value={accountName}
                      onChange={(event) =>
                        setAccountName(event.target.value)
                      }
                      required
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: 12,
                        marginTop: 6,
                      }}
                    />
                  </label>
                )}

                <label>
                  E-posta adresin
                  <input
                    type="email"
                    value={accountEmail}
                    onChange={(event) =>
                      setAccountEmail(event.target.value)
                    }
                    required
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: 12,
                      marginTop: 6,
                    }}
                  />
                </label>

                <label>
                  Şifren
                  <input
                    type="password"
                    value={accountPassword}
                    onChange={(event) =>
                      setAccountPassword(event.target.value)
                    }
                    required
                    minLength={6}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: 12,
                      marginTop: 6,
                    }}
                  />
                </label>

                {authMessage && (
                  <p
                    role="status"
                    style={{
                      fontSize: 13,
                      lineHeight: 1.5,
                      color: '#8a5b45',
                    }}
                  >
                    {authMessage}
                  </p>
                )}

                <button
                  className="signup"
                  type="submit"
                  disabled={authLoading}
                >
                  {authLoading
                    ? 'Lütfen bekle...'
                    : authMode === 'signup'
                      ? 'Üye Ol'
                      : 'Giriş Yap'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(
                      authMode === 'signup' ? 'login' : 'signup'
                    )
                    setAuthMessage('')
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: 8,
                    color: '#806b5d',
                  }}
                >
                  {authMode === 'signup'
                    ? 'Zaten hesabın var mı? Giriş Yap'
                    : 'Henüz hesabın yok mu? Üye Ol'}
                </button>
              </>
            )}
          </form>
        </div>
      )}

      {premiumOpen && (
  <div
    role="presentation"
    onClick={(event) => {
      if (event.target === event.currentTarget) {
        setPremiumOpen(false)
      }
    }}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      background: '#f8f5ef',
      color: '#292522',
      overflowY: 'auto',
      padding: '24px',
    }}
  >
    <div
      style={{
        maxWidth: 1050,
        margin: '0 auto',
      }}
    >
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 0 28px',
          borderBottom: '1px solid #e8e0d5',
        }}
      >
        <h2
          style={{
            letterSpacing: '4px',
            fontSize: 19,
            fontWeight: 500,
            margin: 0,
          }}
        >
          SOLVERAINE
        </h2>

        <button
          onClick={() => setPremiumOpen(false)}
          style={{
            border: '1px solid #d9d0c5',
            background: 'transparent',
            padding: '10px 18px',
            borderRadius: 30,
            cursor: 'pointer',
            color: '#292522',
          }}
        >
          Kapat ×
        </button>
      </header>

      <section
        style={{
          textAlign: 'center',
          padding: '75px 15px 65px',
        }}
      >
        <p className="eyebrow">
          THE PREMIUM EXPERIENCE
        </p>

        <h1
          style={{
            fontFamily: 'Playfair Display, serif',
            fontSize: 'clamp(38px, 7vw, 68px)',
            fontWeight: 400,
            lineHeight: 1.15,
            margin: '20px 0',
          }}
        >
          Beauty without limits.
        </h1>

        <p
          style={{
            maxWidth: 570,
            margin: '0 auto',
            color: '#77706a',
            lineHeight: 1.8,
            fontSize: 16,
          }}
        >
          Kendini keşfetmenin, tarzını ifade etmenin
          ve güzelliğini özgürce deneyimlemenin
          ayrıcalıklı yolu.
        </p>

        <div style={{ marginTop: 30 }}>
          <span
            style={{
              display: 'inline-block',
              padding: '10px 20px',
              border: '1px solid #d8c8ad',
              borderRadius: 30,
              fontSize: 12,
              letterSpacing: 2,
            }}
          >
            ✦ SOLVERAINE PREMIUM
          </span>
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 65,
        }}
      >
        {[
          {
            title: 'Sınırsız Favoriler',
            desc: 'Beğendiğin görünümleri sınır olmadan kaydet.',
          },
          {
            title: 'Özel Koleksiyonlar',
            desc: 'Sana ilham verecek özel makyaj koleksiyonlarını keşfet.',
          },
          {
            title: 'Daha Fazla Stil',
            desc: 'Yeni görünümler ve farklı güzellik deneyimleri.',
          },
          {
            title: 'Özel Ayrıcalıklar',
            desc: 'Gelecekte eklenecek Premium özelliklerinden yararlan.',
          },
        ].map((feature) => (
          <div
            key={feature.title}
            style={{
              background: '#fffdf9',
              border: '1px solid #eee7de',
              padding: '28px 24px',
              borderRadius: 10,
            }}
          >
            <p
              style={{
                color: '#b49a75',
                fontSize: 20,
                marginTop: 0,
              }}
            >
              ✦
            </p>

            <h3
              style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: 21,
                fontWeight: 400,
              }}
            >
              {feature.title}
            </h3>

            <p
              style={{
                color: '#817971',
                fontSize: 14,
                lineHeight: 1.7,
              }}
            >
              {feature.desc}
            </p>
          </div>
        ))}
      </section>

      <section
        style={{
          background: '#292522',
          color: '#fffdf9',
          padding: '45px 25px',
          borderRadius: 12,
          textAlign: 'center',
          marginBottom: 60,
        }}
      >
        <p
          style={{
            letterSpacing: 3,
            fontSize: 11,
            color: '#cbb895',
          }}
        >
          YOUR BEAUTY. YOUR EXPERIENCE.
        </p>

        <h2
          style={{
            fontFamily: 'Playfair Display, serif',
            fontWeight: 400,
            fontSize: 34,
            margin: '18px 0',
          }}
        >
          Solveraine Premium
        </h2>

        <p
          style={{
            color: '#d0c9c0',
            lineHeight: 1.8,
            maxWidth: 480,
            margin: '0 auto 25px',
            fontSize: 14,
          }}
        >
          Daha özgür, daha kişisel ve daha ayrıcalıklı
          bir güzellik deneyimi seni bekliyor.
        </p>

        <span
          style={{
            display: 'inline-block',
            border: '1px solid #bba783',
            padding: '13px 25px',
            borderRadius: 30,
            fontSize: 13,
            letterSpacing: 1,
          }}
        >
          Üyelik sistemi yakında
        </span>

        <p
          style={{
            fontSize: 12,
            color: '#aaa198',
            marginTop: 20,
          }}
        >
          Ödeme sistemi henüz aktif değildir.
        </p>
      </section>

      <section
        style={{
          maxWidth: 700,
          margin: '0 auto 60px',
        }}
      >
        <h2
          style={{
            fontFamily: 'Playfair Display, serif',
            fontSize: 30,
            fontWeight: 400,
            textAlign: 'center',
            marginBottom: 30,
          }}
        >
          Sıkça Sorulan Sorular
        </h2>

        {[
          {
            q: 'Premium üyelik ne zaman aktif olacak?',
            a: 'Üyelik ve ödeme sistemi geliştirme aşamasındadır. Aktif olduğunda bu sayfadan bilgi alabileceksin.',
          },
          {
            q: 'Ücretsiz kullanmaya devam edebilir miyim?',
            a: 'Elbette. Solveraine’in temel güzellik deneyimi ücretsiz olarak sunulmaya devam edecek.',
          },
          {
            q: 'Premium üyelik neler sunacak?',
            a: 'Sınırsız favoriler, özel koleksiyonlar ve gelecekte sunulacak gelişmiş güzellik özellikleri.',
          },
        ].map((item) => (
          <details
            key={item.q}
            style={{
              borderBottom: '1px solid #e4ddd3',
              padding: '19px 4px',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                fontSize: 15,
                fontWeight: 500,
              }}
            >
              {item.q}
            </summary>

            <p
              style={{
                color: '#817971',
                lineHeight: 1.8,
                fontSize: 14,
                marginTop: 14,
              }}
            >
              {item.a}
            </p>
          </details>
        ))}
      </section>

      <footer
        style={{
          textAlign: 'center',
          padding: '25px 0',
          borderTop: '1px solid #e8e0d5',
          color: '#91877d',
          fontSize: 12,
        }}
      >
        SOLVERAINE · Discover Your Beauty
      </footer>
      </div>
  </div>
)}

    </>
  )}

    </main>
  )
}

export default App