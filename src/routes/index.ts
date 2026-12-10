import { Router } from 'express';
import { login, me } from '../controllers/authController';
import { dashboardStats } from '../controllers/dashboardController';
import { createDoctor, deleteDoctor, doctorFilters, getDoctor, listDoctorPatients, listDoctors, updateDoctor } from '../controllers/doctorController';
import { createPatient, deletePatient, listPatients, updatePatient } from '../controllers/patientController';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', service: 'doctor-tracker-backend' }));
router.post('/auth/login', login);

// Everything below requires a valid JWT.
router.use(requireAuth);
router.get('/auth/me', me);
router.get('/dashboard/stats', dashboardStats);
router.get('/doctors/filters', doctorFilters);
router.get('/doctors', listDoctors);
router.post('/doctors', createDoctor);
router.get('/doctors/:id', getDoctor);
router.put('/doctors/:id', updateDoctor);
router.delete('/doctors/:id', deleteDoctor);
router.get('/doctors/:id/patients', listDoctorPatients);
router.get('/patients', listPatients);
router.post('/patients', createPatient);
router.put('/patients/:id', updatePatient);
router.delete('/patients/:id', deletePatient);

export default router;
