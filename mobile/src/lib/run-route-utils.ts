export type RoutePoint = { latitude: number; longitude: number; timestamp: number }
export type RunRoute = {
  id: string
  startedAt: number
  endedAt: number
  points: RoutePoint[]
  distanceMeters: number
}
export type ActiveRun = { id: string; startedAt: number; points: RoutePoint[] }

const EARTH_RADIUS_METERS = 6_371_000

export function distanceBetween(first: RoutePoint, second: RoutePoint) {
  const radians = (degrees: number) => degrees * Math.PI / 180
  const latitudeDelta = radians(second.latitude - first.latitude)
  const longitudeDelta = radians(second.longitude - first.longitude)
  const firstLatitude = radians(first.latitude)
  const secondLatitude = radians(second.latitude)
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(firstLatitude) * Math.cos(secondLatitude) * Math.sin(longitudeDelta / 2) ** 2
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine))
}

export function calculateDistance(points: RoutePoint[]) {
  return points.slice(1).reduce((distance, point, index) => {
    const segment = distanceBetween(points[index], point)
    return segment >= 3 && segment <= 100 ? distance + segment : distance
  }, 0)
}

export function formatDistance(meters: number) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} км` : `${Math.round(meters)} м`
}

export function formatDuration(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
}

export function getRoutePreviewSegments(points: RoutePoint[]) {
  if (points.length < 2) return []
  const stride = Math.max(1, Math.ceil(points.length / 48))
  const sampled = points.filter((_, index) => index % stride === 0 || index === points.length - 1)
  const latitudes = sampled.map((point) => point.latitude)
  const longitudes = sampled.map((point) => point.longitude)
  const minLatitude = Math.min(...latitudes)
  const maxLatitude = Math.max(...latitudes)
  const minLongitude = Math.min(...longitudes)
  const maxLongitude = Math.max(...longitudes)
  const latitudeSpan = maxLatitude - minLatitude || 0.00001
  const longitudeSpan = maxLongitude - minLongitude || 0.00001
  const projected = sampled.map((point) => ({
    x: 6 + (point.longitude - minLongitude) / longitudeSpan * 128,
    y: 6 + (maxLatitude - point.latitude) / latitudeSpan * 64,
  }))
  return projected.slice(1).map((point, index) => {
    const previous = projected[index]
    const dx = point.x - previous.x
    const dy = point.y - previous.y
    return { x: (point.x + previous.x) / 2, y: (point.y + previous.y) / 2, length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) }
  })
}
