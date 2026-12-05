import { Router } from 'express'
import Booking from '../models/Booking.js'
import { requireAuth,requireRole } from '../middleware/auth.js'
import { assert } from '../utils/validation.js'
const router=Router()
router.get('/me/receipts',requireAuth,requireRole('mother'),async(req,res)=>res.json({items:await Booking.find({mother:req.user.id,'payment.captured':true,'payment.kind':'paid'}).select('_id createdAt startAt expertName payment').sort({createdAt:-1})}))
router.get('/bookings/:id/receipt',requireAuth,requireRole('mother'),async(req,res)=>{
 const b=await Booking.findOne({_id:req.params.id,mother:req.user.id,'payment.captured':true,'payment.kind':'paid'}).populate('service');assert(b,'Paid booking not found.',404)
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const rows=[['Receipt','RCPT-'+b.id],['Date',b.createdAt.toISOString().slice(0,10)],['Paid by',req.user.name],['Email',req.user.email],['Service',b.service?.title||'Consultation'],['Expert',b.expertName],['Amount received','₹'+b.payment.amount.toFixed(2)],['Payment reference',b.payment.paymentId],['Status',b.payment.refunded?'Refund initiated':'Captured']]
 // HTML (UTF-8) keeps names in any Indian script intact; users can print it to PDF from the browser.
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Garbhika receipt</title><style>body{font-family:system-ui,'Noto Sans','Noto Sans Devanagari',sans-serif;max-width:640px;margin:40px auto;color:#222}td{padding:6px 12px 6px 0;vertical-align:top}td:first-child{color:#666}</style></head><body><h1>Garbhika – Payment Receipt</h1><table>${rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table><p><small>This receipt is not a GST tax invoice.</small></p></body></html>`
 res.set('Cache-Control','no-store').json({name:'Garbhika-receipt-'+b.id+'.html',mime:'text/html',base64:Buffer.from(html,'utf8').toString('base64')})
})
export default router
