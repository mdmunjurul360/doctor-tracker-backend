import { Schema, model } from 'mongoose';

export const PATIENT_CONDITIONS = ['Stable', 'Improving', 'Critical', 'Recovered', 'Under Observation'] as const;
export const GENDERS = ['Male', 'Female', 'Other'] as const;

const patientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 0, max: 130 },
    gender: { type: String, enum: GENDERS, required: true },
    phone: { type: String, trim: true, default: '' },
    condition: { type: String, enum: PATIENT_CONDITIONS, required: true, default: 'Stable' },
    diagnosis: { type: String, trim: true, default: '' },
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  },
  { timestamps: true }
);
patientSchema.index({ doctor: 1, createdAt: -1 });
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({ createdAt: -1 });
patientSchema.index({ name: 'text', diagnosis: 'text', phone: 'text' });

export const Patient = model('Patient', patientSchema);
