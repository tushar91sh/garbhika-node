import { logger } from '../config/logger.js'

export function notFound(req, res) {
  res.status(404).json({ message: 'We could not find that page or action. Please check the link and try again.', requestId: req.id })
}

export function errorHandler(error, req, res, _next) {
  if (error?.code === 11000) return res.status(409).json({ message: error.userMessage || 'This record already exists.' })
  if (error?.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier.' })
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ message: 'Some information needs attention. Please review the form and try again.', requestId: req.id })
  }
  const status = error.status || 500
  if (status >= 500) logger.error('Unhandled error', { requestId: req.id, path: req.originalUrl, error: error.message, stack: error.stack })
  const production = process.env.NODE_ENV === 'production'
  const productionFailure = production && status >= 500
  const rawMessage = error.userMessage || error.message || ''
  const technicalDetail = /(?:\bstack\b|\btrace\b|\bexception\b|\bundefined\b|\bnull\b|\bE[A-Z_]{3,}\b|\b(?:mongodb|mongoose|redis|kms|aws|s3|jwt|secret|environment variable|env var|api key|health_data_key|database|internal server)\b|\bat\s+\w+\s*\()/i.test(rawMessage)
  const message = productionFailure
    ? 'Sorry, this service is temporarily unavailable. Please try again shortly.'
    : status === 500 ? 'Something went wrong. Please try again.'
      : production && status >= 400 ? (technicalDetail ? 'We could not complete that request. Please check your information and try again.' : rawMessage || 'We could not complete that request. Please check your information and try again.')
        : error.message
  res.status(status).json({ message, requestId: req.id })
}
