import { z } from 'zod';
import { Doctor } from '../models/Doctor';
import { Patient } from '../models/Patient';
import { ApiError, asyncHandler, dateRange, escapeRegex, parsePagination } from '../utils/http';

const doctorSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  specialization: z.string().trim().min(2, 'Specialization is required'),
  hospital: z.string().trim().min(2, 'Hospital is required'),
  phone: z.string().trim().min(6, 'Phone is required'),
  email: z.string().trim().email('Valid email is required'),
});

export const listDoctors = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { ...dateRange(req.query) };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { specialization: rx }, { hospital: rx }, { email: rx }, { phone: rx }];
  }
  if (typeof req.query.specialization === 'string' && req.query.specialization) filter.specialization = req.query.specialization;
  if (typeof req.query.hospital === 'string' && req.query.hospital) filter.hospital = req.query.hospital;
  const sortField = ['name', 'createdAt', 'specialization'].includes(String(req.query.sort)) ? String(req.query.sort) : 'createdAt';
  const sortDir = req.query.order === 'asc' ? 1 : -1;

  const [total, doctors] = await Promise.all([
    Doctor.countDocuments(filter),
    Doctor.find(filter).sort({ [sortField]: sortDir }).skip(skip).limit(limit).lean(),
  ]);
  // One grouped query for patient counts instead of N+1 queries.
  const counts = await Patient.aggregate([
    { $match: { doctor: { $in: doctors.map(d => d._id) } } },
    { $group: { _id: '$doctor', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map(c => [String(c._id), c.count]));
  res.json({
    success: true,
    data: doctors.map(d => ({ ...d, patientCount: countMap.get(String(d._id)) || 0 })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export const doctorFilters = asyncHandler(async (_req, res) => {
  const [specializations, hospitals] = await Promise.all([
    Doctor.distinct('specialization'), Doctor.distinct('hospital'),
  ]);
  res.json({ success: true, data: { specializations: specializations.sort(), hospitals: hospitals.sort() } });
});

export const getDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  const patientCount = await Patient.countDocuments({ doctor: doctor._id });
  res.json({ success: true, data: { ...doctor, patientCount } });
});

export const createDoctor = asyncHandler(async (req, res) => {
  const data = doctorSchema.parse(req.body);
  const doctor = await Doctor.create(data);
  res.status(201).json({ success: true, data: { ...doctor.toObject(), patientCount: 0 } });
});

export const updateDoctor = asyncHandler(async (req, res) => {
  const data = doctorSchema.partial().parse(req.body);
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, data: doctor });
});

export const deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndDelete(req.params.id);
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  await Patient.deleteMany({ doctor: doctor._id });
  res.json({ success: true, message: 'Doctor and their patients deleted' });
});

export const listDoctorPatients = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { doctor: doctor._id, ...dateRange(req.query) };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) { const rx = new RegExp(escapeRegex(search), 'i'); filter.$or = [{ name: rx }, { diagnosis: rx }, { phone: rx }]; }
  if (typeof req.query.condition === 'string' && req.query.condition) filter.condition = req.query.condition;
  const [total, patients] = await Promise.all([
    Patient.countDocuments(filter),
    Patient.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
  ]);
  res.json({ success: true, data: patients, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});
