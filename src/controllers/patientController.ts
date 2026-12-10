import { z } from 'zod';
import { Doctor } from '../models/Doctor';
import { GENDERS, PATIENT_CONDITIONS, Patient } from '../models/Patient';
import { ApiError, asyncHandler, dateRange, escapeRegex, parsePagination } from '../utils/http';

const patientSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  age: z.coerce.number().int().min(0).max(130),
  gender: z.enum(GENDERS),
  phone: z.string().trim().optional().default(''),
  condition: z.enum(PATIENT_CONDITIONS),
  diagnosis: z.string().trim().optional().default(''),
  doctor: z.string().min(1, 'Doctor is required'),
});

export const listPatients = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { ...dateRange(req.query) };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) { const rx = new RegExp(escapeRegex(search), 'i'); filter.$or = [{ name: rx }, { diagnosis: rx }, { phone: rx }]; }
  if (typeof req.query.condition === 'string' && req.query.condition) filter.condition = req.query.condition;
  if (typeof req.query.gender === 'string' && req.query.gender) filter.gender = req.query.gender;
  if (typeof req.query.doctor === 'string' && req.query.doctor) filter.doctor = req.query.doctor;
  const [total, patients] = await Promise.all([
    Patient.countDocuments(filter),
    Patient.find(filter).populate('doctor', 'name specialization hospital')
      .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
  ]);
  res.json({ success: true, data: patients, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

export const createPatient = asyncHandler(async (req, res) => {
  const data = patientSchema.parse(req.body);
  const doctor = await Doctor.findById(data.doctor).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  const patient = await Patient.create(data);
  const populated = await Patient.findById(patient._id).populate('doctor', 'name specialization hospital').lean();
  res.status(201).json({ success: true, data: populated });
});

export const updatePatient = asyncHandler(async (req, res) => {
  const data = patientSchema.partial().parse(req.body);
  if (data.doctor) {
    const doctor = await Doctor.findById(data.doctor).lean();
    if (!doctor) throw new ApiError(404, 'Doctor not found');
  }
  const patient = await Patient.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true })
    .populate('doctor', 'name specialization hospital').lean();
  if (!patient) throw new ApiError(404, 'Patient not found');
  res.json({ success: true, data: patient });
});

export const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndDelete(req.params.id);
  if (!patient) throw new ApiError(404, 'Patient not found');
  res.json({ success: true, message: 'Patient deleted' });
});
