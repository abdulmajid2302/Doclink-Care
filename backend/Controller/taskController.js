import Task from '../Models/Task.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';

/**
 * Smart Task Delegation — doctors create tasks for themselves or hand them
 * to a clinic assistant; assistants see and update only what was delegated
 * to them within their own doctor's practice.
 */

const STATUS_ORDER = { open: 0, in_progress: 1, done: 2 };
const PRIORITY_ORDER = { high: 0, normal: 1, low: 2 };

const sortTasks = (tasks) =>
  tasks.sort((a, b) => {
    const byStatus = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
    if (byStatus !== 0) return byStatus;
    const byPriority = (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
    if (byPriority !== 0) return byPriority;
    const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    if (aDue !== bDue) return aDue - bDue;
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

const countsOf = (tasks) => ({
  open: tasks.filter((t) => t.status === 'open').length,
  in_progress: tasks.filter((t) => t.status === 'in_progress').length,
  done: tasks.filter((t) => t.status === 'done').length,
  total: tasks.length,
});

const isValidStatus = (s) => ['open', 'in_progress', 'done'].includes(s);
const isValidPriority = (p) => ['low', 'normal', 'high'].includes(p);

/* ── Doctor ──────────────────────────────────────────── */

export const listTasks = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { status, assignee } = req.query;

    const filter = { doctorId };
    if (status && isValidStatus(status)) filter.status = status;
    if (assignee === 'me') filter.assignedTo = null;
    else if (assignee === 'assistants') filter.assignedTo = { $ne: null };

    const tasks = await Task.find(filter)
      .populate('patientId', 'name')
      .lean();

    const all = await Task.find({ doctorId }).lean();

    return res.json({
      success: true,
      data: { tasks: sortTasks(tasks), counts: countsOf(all) },
    });
  } catch (err) {
    console.error('[Tasks] listTasks error:', err);
    return res.status(500).json({ success: false, message: 'Could not load tasks.' });
  }
};

export const createTask = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { title, description, assignedTo, priority, dueDate, patientId } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required.' });
    }
    if (priority && !isValidPriority(priority)) {
      return res.status(400).json({ success: false, message: 'Invalid priority.' });
    }

    let assignedToName = '';
    let assignedToId = null;
    if (assignedTo) {
      // Delegation is only allowed to an assistant of THIS doctor's practice.
      const assistant = await ClinicAssistant.findOne({ _id: assignedTo, doctorId }).lean();
      if (!assistant) {
        return res.status(403).json({ success: false, message: 'You can only delegate to your own clinic assistants.' });
      }
      assignedToId = assistant._id;
      assignedToName = assistant.name || '';
    }

    let due = null;
    if (dueDate) {
      const parsed = new Date(dueDate);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid due date.' });
      }
      due = parsed;
    }

    const task = await Task.create({
      doctorId,
      patientId: patientId || null,
      title: String(title).trim().slice(0, 200),
      description: String(description || '').trim().slice(0, 1000),
      assignedTo: assignedToId,
      assignedToName,
      priority: priority || 'normal',
      dueDate: due,
      createdBy: { userId: req.user._id, role: 'doctor' },
    });

    return res.status(201).json({
      success: true,
      message: assignedToId ? `Task delegated to ${assignedToName}.` : 'Task created.',
      data: task,
    });
  } catch (err) {
    console.error('[Tasks] createTask error:', err);
    return res.status(500).json({ success: false, message: 'Could not create the task.' });
  }
};

export const updateTask = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const task = await Task.findOne({ _id: req.params.id, doctorId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const { title, description, assignedTo, priority, dueDate, status } = req.body || {};

    if (status !== undefined) {
      if (!isValidStatus(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status.' });
      }
      task.status = status;
      task.completedAt = status === 'done' ? new Date() : null;
    }
    if (priority !== undefined) {
      if (!isValidPriority(priority)) {
        return res.status(400).json({ success: false, message: 'Invalid priority.' });
      }
      task.priority = priority;
    }
    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ success: false, message: 'Task title cannot be empty.' });
      }
      task.title = String(title).trim().slice(0, 200);
    }
    if (description !== undefined) task.description = String(description).trim().slice(0, 1000);
    if (dueDate !== undefined) {
      if (dueDate === null || dueDate === '') {
        task.dueDate = null;
      } else {
        const parsed = new Date(dueDate);
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid due date.' });
        }
        task.dueDate = parsed;
      }
    }
    if (assignedTo !== undefined) {
      if (!assignedTo) {
        task.assignedTo = null;
        task.assignedToName = '';
      } else {
        const assistant = await ClinicAssistant.findOne({ _id: assignedTo, doctorId }).lean();
        if (!assistant) {
          return res.status(403).json({ success: false, message: 'You can only delegate to your own clinic assistants.' });
        }
        task.assignedTo = assistant._id;
        task.assignedToName = assistant.name || '';
      }
    }

    await task.save();

    return res.json({ success: true, message: 'Task updated.', data: task });
  } catch (err) {
    console.error('[Tasks] updateTask error:', err);
    return res.status(500).json({ success: false, message: 'Could not update the task.' });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, doctorId: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    return res.json({ success: true, message: 'Task deleted.' });
  } catch (err) {
    console.error('[Tasks] deleteTask error:', err);
    return res.status(500).json({ success: false, message: 'Could not delete the task.' });
  }
};

/* ── Assistant ───────────────────────────────────────── */

export const listMyTasks = async (req, res) => {
  try {
    const assistant = req.user;
    const { status } = req.query;

    const filter = { doctorId: assistant.doctorId, assignedTo: assistant._id };
    if (status && isValidStatus(status)) filter.status = status;

    const tasks = await Task.find(filter).populate('patientId', 'name').lean();

    return res.json({
      success: true,
      data: { tasks: sortTasks(tasks), counts: countsOf(tasks) },
    });
  } catch (err) {
    console.error('[Tasks] listMyTasks error:', err);
    return res.status(500).json({ success: false, message: 'Could not load your tasks.' });
  }
};

export const updateMyTaskStatus = async (req, res) => {
  try {
    const assistant = req.user;
    const { status } = req.body || {};
    if (!isValidStatus(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    // Assistants can only touch tasks delegated to them by their own doctor.
    const task = await Task.findOne({
      _id: req.params.id,
      doctorId: assistant.doctorId,
      assignedTo: assistant._id,
    });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    task.status = status;
    task.completedAt = status === 'done' ? new Date() : null;
    await task.save();

    return res.json({ success: true, message: 'Task updated.', data: task });
  } catch (err) {
    console.error('[Tasks] updateMyTaskStatus error:', err);
    return res.status(500).json({ success: false, message: 'Could not update the task.' });
  }
};
