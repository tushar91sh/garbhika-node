// Legacy operational endpoints retained with metadata-only projections.
import { Router } from 'express'
import { requireAuth,requireAdminAccess,requireRole } from '../middleware/auth.js'
import { ADMIN_PERMISSION_KEYS, validAdminPermissions } from '../services/admin-permissions.js'
import { clean, passwordOk, validEmail } from '../utils/validation.js'
import User from '../models/User.js'
import Booking from '../models/Booking.js'
import Inquiry from '../models/Inquiry.js'
import Subscriber from '../models/Subscriber.js'
import CommunityMember from '../models/CommunityMember.js'
import AuditLog from '../models/AuditLog.js'
import { assert } from '../utils/validation.js'
const router=Router();router.use(requireAuth,requireAdminAccess)
const resources={users:User,bookings:Booking,inquiries:Inquiry,subscribers:Subscriber,community:CommunityMember,audit:AuditLog}

// Only the environment-managed superadmin can delegate or revoke administrative access.
router.get('/staff',requireRole('superadmin'),async(_req,res)=>{
 const items=await User.find({role:'staff'}).select('name email adminUsername adminPermissions status createdAt lastLoginAt').sort({createdAt:-1}).lean()
 res.json({items,permissions:ADMIN_PERMISSION_KEYS})
})
router.post('/staff',requireRole('superadmin'),async(req,res)=>{
 const name=clean(req.body.name),email=clean(req.body.email).toLowerCase(),username=clean(req.body.username).toLowerCase(),password=req.body.password,permissions=req.body.permissions
 assert(name.length>=2&&name.length<=80,'Enter a name between 2 and 80 characters.')
 assert(validEmail(email),'Enter a valid email address.')
 assert(/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username),'Username must be 3–40 letters, numbers, dots, underscores, or hyphens.')
 assert(passwordOk(password),'Set a password between 8 and 72 UTF-8 bytes.')
 assert(validAdminPermissions(permissions),'Choose valid staff permissions.')
 assert(!await User.exists({$or:[{email},{adminUsername:username}]}),'That email or username is already in use.',409)
 const staff=await User.create({name,email,adminUsername:username,passwordHash:await User.hashPassword(password),role:'staff',status:'active',emailVerified:true,verificationMethod:'admin',adminPermissions:[...new Set(permissions)],envManagedAdmin:false})
 await AuditLog.create({actor:req.user.id,actorEmail:req.user.email,action:'staff.created',resource:'admin',resourceId:staff.id,details:{permissions:staff.adminPermissions}})
 res.status(201).json({item:{id:staff.id,name:staff.name,email:staff.email,username:staff.adminUsername,permissions:staff.adminPermissions,status:staff.status}})
})
router.patch('/staff/:id',requireRole('superadmin'),async(req,res)=>{
 const staff=await User.findOne({_id:req.params.id,role:'staff'});assert(staff,'Staff account not found.',404)
 const before={permissions:staff.adminPermissions,status:staff.status}
 if(req.body.permissions!==undefined){assert(validAdminPermissions(req.body.permissions),'Choose valid staff permissions.');staff.adminPermissions=[...new Set(req.body.permissions)]}
 if(req.body.status!==undefined){assert(['active','suspended'].includes(req.body.status),'Choose active or suspended status.');staff.status=req.body.status}
 assert(req.body.permissions!==undefined||req.body.status!==undefined,'No staff access changes were provided.')
 assert(clean(req.body.reason).length>=3,'Add a short reason for this access change.')
 staff.tokenVersion=(staff.tokenVersion||0)+1
 await staff.save()
 await AuditLog.create({actor:req.user.id,actorEmail:req.user.email,action:'staff.access.updated',resource:'admin',resourceId:staff.id,details:{before,after:{permissions:staff.adminPermissions,status:staff.status},reason:clean(req.body.reason).slice(0,500)}})
 res.json({item:{id:staff.id,name:staff.name,email:staff.email,username:staff.adminUsername,permissions:staff.adminPermissions,status:staff.status}})
})
router.get('/stats',async(_req,res)=>res.json({users:await User.countDocuments({role:{$in:['mother','user']}}),bookings:await Booking.countDocuments(),inquiries:await Inquiry.countDocuments(),subscribers:await Subscriber.countDocuments(),community:await CommunityMember.countDocuments()}))
router.get('/:resource',async(req,res)=>{const model=Object.hasOwn(resources,req.params.resource)?resources[req.params.resource]:null;assert(model,'Resource not found.',404);const page=Math.max(1,Number(req.query.page)||1),limit=Math.max(1,Math.min(100,Number(req.query.limit)||25)),filter=req.params.resource==='users'?{role:{$in:['mother','user']}}:{},select=req.params.resource==='users'?'name email role status emailVerified createdAt':req.params.resource==='bookings'?'-notes -request.noteCipher':'';res.json({items:await model.find(filter).select(select).skip((page-1)*limit).limit(limit).sort({createdAt:-1}),page,limit,total:await model.countDocuments(filter)})})
export default router
