import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { Doctor } from '../models/Doctor';
import { Patient, PATIENT_CONDITIONS } from '../models/Patient';
import { User } from '../models/User';

const doctors = [
  ['Dr. Ayesha Rahman', 'Cardiology', 'City Heart Hospital'],
  ['Dr. Tanvir Hasan', 'Neurology', 'National Medical Center'],
  ['Dr. Farhana Islam', 'Pediatrics', 'Children Care Hospital'],
  ['Dr. Mahmudul Karim', 'Orthopedics', 'General Hospital Dhaka'],
  ['Dr. Nusrat Jahan', 'Gynecology', 'Women Health Center'],
  ['Dr. Ariful Hoque', 'Dermatology', 'Skin Care Clinic'],
  ['Dr. Sharmin Akter', 'Internal Medicine', 'City Heart Hospital'],
  ['Dr. Imran Chowdhury', 'Ophthalmology', 'Eye Care Institute'],
  ['Dr. Rashedul Alam', 'General Surgery', 'General Hospital Dhaka'],
  ['Dr. Sadia Afrin', 'Psychiatry', 'Mind Care Center'],
  ['Dr. Kamrul Hasan', 'ENT', 'National Medical Center'],
  ['Dr. Mitu Das', 'Dentistry', 'Smile Dental Care'],
] as const;

const firstNames = ['Rahim', 'Karim', 'Fatema', 'Aminul', 'Rokeya', 'Sumon', 'Nasrin', 'Hasan', 'Shirin', 'Alamgir', 'Priya', 'Rasel', 'Momena', 'Jahid', 'Tania', 'Biplob', 'Shahina', 'Rubel', 'Anika', 'Mizan'];
const lastNames = ['Uddin', 'Begum', 'Hossain', 'Akter', 'Mia', 'Khatun', 'Ahmed', 'Sultana'];
const diagnoses = ['Hypertension follow-up', 'Seasonal fever', 'Post-surgery review', 'Diabetes management', 'Migraine assessment', 'Joint pain therapy', 'Asthma review', 'Routine health check'];

// Deterministic pseudo-random so demo data looks the same on every boot.
let s = 42;
const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

export async function seedIfEmpty(): Promise<void> {
  const existingAdmin = await User.findOne({ email: env.adminEmail }).lean();
  if (!existingAdmin) {
    await User.create({ name: env.adminName, email: env.adminEmail, passwordHash: await bcrypt.hash(env.adminPassword, 10), role: 'admin' });
    console.log(`[seed] Admin created: ${env.adminEmail}`);
  }
  if (!env.seedDemo) return;
  if ((await Doctor.countDocuments()) > 0) return;

  const now = Date.now();
  const doctorDocs = await Doctor.insertMany(
    doctors.map(([name, specialization, hospital], i) => ({
      name, specialization, hospital,
      phone: `+88017000000${String(i + 10)}`,
      email: `${name.replace('Dr. ', '').toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      createdAt: new Date(now - (60 - i * 4) * 86400000),
      updatedAt: new Date(now - (60 - i * 4) * 86400000),
    }))
  );

  const patients = Array.from({ length: 64 }, (_, i) => {
    const daysAgo = Math.floor(rand() * 55);
    const created = new Date(now - daysAgo * 86400000 - Math.floor(rand() * 3600000));
    return {
      name: `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(rand() * lastNames.length)]}`,
      age: 4 + Math.floor(rand() * 78),
      gender: i % 3 === 2 ? 'Other' : i % 2 === 0 ? 'Male' : 'Female',
      phone: `+88018${String(10000000 + i * 137).slice(0, 8)}`,
      condition: PATIENT_CONDITIONS[Math.floor(rand() * PATIENT_CONDITIONS.length)],
      diagnosis: diagnoses[Math.floor(rand() * diagnoses.length)],
      doctor: doctorDocs[i % doctorDocs.length]._id,
      createdAt: created, updatedAt: created,
    };
  });
  await Patient.insertMany(patients);
  console.log(`[seed] Demo data: ${doctorDocs.length} doctors, ${patients.length} patients`);
}
