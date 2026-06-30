const express  = require('express');
const Employee = require('../models/Employee');
const router   = express.Router();

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6',
                '#06b6d4','#f97316','#ec4899','#14b8a6','#6366f1'];

// GET all employees
router.get('/', async (req, res) => {
  const employees = await Employee.find().sort({ name: 1 });
  res.json({ employees });
});

// POST create employee
router.post('/', async (req, res) => {
  try {
    const { name, role, department } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Name required' });

    const count = await Employee.countDocuments();
    const color = COLORS[count % COLORS.length];

    const emp = await Employee.create({
      name: name.trim(),
      role: role?.trim() || 'Staff',
      department: department?.trim() || 'General',
      color
    });
    res.status(201).json({ employee: emp });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PUT update employee
router.put('/:id', async (req, res) => {
  try {
    const emp = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ employee: emp });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// DELETE employee
router.delete('/:id', async (req, res) => {
  await Employee.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
