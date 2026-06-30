const express = require('express');
const Shift   = require('../models/Shift');
const { detectConflict, toMins, adjDates } = require('../utils/conflict');
const router  = express.Router();

// GET /api/shifts  — all shifts, optionally filtered
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, sno } = req.query;
    const filter = {};
    if (sno) filter.sno = sno.toUpperCase();
    if (startDate && endDate) filter.date = { $gte: startDate, $lte: endDate };
    else if (startDate)       filter.date = { $gte: startDate };
    const shifts = await Shift.find(filter).sort({ date: 1, startMins: 1 });
    res.json({ shifts });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/shifts/check — conflict check only, no save
router.post('/check', async (req, res) => {
  try {
    const { sno, date, startTime, endTime, excludeId } = req.body;
    if (!sno || !date || !startTime || !endTime)
      return res.status(400).json({ message: 'sno, date, startTime, endTime required' });

    const existing = await Shift.find({ sno: sno.toUpperCase(), date: { $in: adjDates(date) } });
    const result   = detectConflict({ date, startTime, endTime }, existing, excludeId);

    if (result.conflict) {
      const c = result.with;
      return res.json({
        available: false,
        conflict: { _id: c._id, task: c.task, startTime: c.startTime, endTime: c.endTime, date: c.date }
      });
    }
    res.json({ available: true });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/shifts — book a shift
router.post('/', async (req, res) => {
  try {
    const { sno, name, rank, date, startTime, endTime, task } = req.body;
    if (!sno || !name || !rank || !date || !startTime || !endTime)
      return res.status(400).json({ message: 'sno, name, rank, date, startTime, endTime are required' });

    const SNO = sno.toUpperCase().trim();
    const existing = await Shift.find({ sno: SNO, date: { $in: adjDates(date) } });
    const { conflict, with: clash } = detectConflict({ date, startTime, endTime }, existing);

    if (conflict) {
      return res.status(409).json({
        conflict:  true,
        message:   `${name} (${SNO}) already has a booked slot that overlaps with this time. Please choose a different time.`,
        clashWith: { task: clash.task || 'Duty', startTime: clash.startTime, endTime: clash.endTime, date: clash.date }
      });
    }

    const shift = await Shift.create({
      sno: SNO, name: name.trim(), rank: rank.trim(),
      date, startTime, endTime,
      startMins: toMins(startTime),
      endMins:   toMins(endTime),
      task: task?.trim() || ''
    });
    res.status(201).json({ shift });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// DELETE /api/shifts/:id
router.delete('/:id', async (req, res) => {
  await Shift.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
