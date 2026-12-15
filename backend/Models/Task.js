import mongoose from 'mongoose';

/**
 * Smart Task Delegation — work a doctor creates for themselves or hands to
 * a clinic assistant (follow-up calls, report chasing, prescription prep…).
 *
 * `assignedTo: null` means the task stays with the doctor; otherwise it is
 * delegated to one of the doctor's ClinicAssistant accounts.
 */
const taskSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClinicAssistant',
      default: null,
    },
    // Denormalized so lists render without a populate.
    assignedToName: {
      type: String,
      trim: true,
      default: '',
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high'],
      default: 'normal',
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'done'],
      default: 'open',
      index: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    source: {
      type: String,
      enum: ['manual', 'auto'],
      default: 'manual',
    },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId },
      role: { type: String, enum: ['doctor', 'assistant'], default: 'doctor' },
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

taskSchema.index({ doctorId: 1, status: 1 });
taskSchema.index({ doctorId: 1, assignedTo: 1, status: 1 });

const Task = mongoose.model('Task', taskSchema);

export default Task;
