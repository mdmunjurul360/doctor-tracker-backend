import { Doctor } from '../models/Doctor';
import { Patient } from '../models/Patient';
import { asyncHandler } from '../utils/http';

export const dashboardStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
  const last7 = new Date(startOfToday); last7.setDate(last7.getDate() - 6);
  const last30 = new Date(startOfToday); last30.setDate(last30.getDate() - 29);

  const [totalDoctors, totalPatients, patientsToday, patientsLast7, patientsLast30,
    patientsPerDoctor, bySpecialization, byCondition, daily, recentPatients] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
    Patient.countDocuments({ createdAt: { $gte: startOfToday } }),
    Patient.countDocuments({ createdAt: { $gte: last7 } }),
    Patient.countDocuments({ createdAt: { $gte: last30 } }),
    Patient.aggregate([
      { $group: { _id: '$doctor', patients: { $sum: 1 } } },
      { $lookup: { from: 'doctors', localField: '_id', foreignField: '_id', as: 'doctor' } },
      { $unwind: '$doctor' },
      { $project: { _id: 0, doctorId: '$_id', name: '$doctor.name', specialization: '$doctor.specialization', patients: 1 } },
      { $sort: { patients: -1 } },
      { $limit: 8 },
    ]),
    Doctor.aggregate([
      { $group: { _id: '$specialization', doctors: { $sum: 1 } } },
      { $project: { _id: 0, name: '$_id', value: '$doctors' } },
      { $sort: { value: -1 } },
    ]),
    Patient.aggregate([
      { $group: { _id: '$condition', patients: { $sum: 1 } } },
      { $project: { _id: 0, name: '$_id', value: '$patients' } },
      { $sort: { value: -1 } },
    ]),
    Patient.aggregate([
      { $match: { createdAt: { $gte: last30 } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, patients: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Patient.find().populate('doctor', 'name specialization').sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  // Fill missing days with 0 so the chart line is continuous.
  const dailyMap = new Map(daily.map((d: { _id: string; patients: number }) => [d._id, d.patients]));
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(last30); d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key, patients: dailyMap.get(key) || 0 };
  });

  res.json({
    success: true,
    data: {
      totals: { totalDoctors, totalPatients, patientsToday, patientsLast7, patientsLast30 },
      patientsPerDoctor, bySpecialization, byCondition, last30Days, recentPatients,
    },
  });
});
