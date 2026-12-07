const Todo = require('../models/Todo');

/**
 * Format a Date into a local YYYY-MM-DD key for grouping by calendar day.
 */
const toDayKey = (d) => {
  const date = new Date(d);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// @desc    Get all todos
// @route   GET /api/todos
exports.getTodos = async (req, res, next) => {
  try {
    const { view, startDate, endDate } = req.query;
    const query = {};

    if (view === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      query.date = { $gte: today, $lt: tomorrow };
    } else if (view === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 6);
      weekAgo.setHours(0, 0, 0, 0);
      query.date = { $gte: weekAgo };
    } else if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return res.status(400).json({ message: 'Invalid startDate or endDate' });
      }
      query.date = { $gte: start, $lte: end };
    }

    const todos = await Todo.find(query).sort({ date: -1, createdAt: -1 });
    res.json(todos);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a todo
// @route   POST /api/todos
exports.createTodo = async (req, res, next) => {
  try {
    const { text, category, date } = req.body;

    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Please provide todo text' });
    }

    let parsedDate = new Date();
    if (date !== undefined) {
      parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date format' });
      }
    }

    const todo = await Todo.create({
      text: text.trim(),
      category: category || 'personal',
      date: parsedDate
    });

    res.status(201).json(todo);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a todo
// @route   PUT /api/todos/:id
exports.updateTodo = async (req, res, next) => {
  try {
    const updates = {};

    if (req.body.text !== undefined) {
      if (typeof req.body.text !== 'string' || !req.body.text.trim()) {
        return res.status(400).json({ message: 'Todo text cannot be empty' });
      }
      updates.text = req.body.text.trim();
    }
    if (req.body.completed !== undefined) {
      if (typeof req.body.completed !== 'boolean') {
        return res.status(400).json({ message: 'Completed must be a boolean' });
      }
      updates.completed = req.body.completed;
    }
    if (req.body.category !== undefined) {
      updates.category = req.body.category;
    }
    if (req.body.date !== undefined) {
      const parsedDate = new Date(req.body.date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date format' });
      }
      updates.date = parsedDate;
    }

    const updatedTodo = await Todo.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedTodo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    res.json(updatedTodo);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a todo
// @route   DELETE /api/todos/:id
exports.deleteTodo = async (req, res, next) => {
  try {
    const todo = await Todo.findByIdAndDelete(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    res.json({ message: 'Todo deleted successfully', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

// @desc    Get statistics
// @route   GET /api/todos/stats
exports.getStats = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    const recentTodos = await Todo.find({
      date: { $gte: thirtyDaysAgo, $lt: tomorrow }
    });

    const byDay = new Map();
    for (const todo of recentTodos) {
      const key = toDayKey(todo.date);
      const entry = byDay.get(key) || { completed: 0, total: 0 };
      entry.total += 1;
      if (todo.completed) entry.completed += 1;
      byDay.set(key, entry);
    }

    const todayStats = byDay.get(toDayKey(today)) || { completed: 0, total: 0 };

    // Calculate streak (today only breaks if completed === false? keep prior streak alive while today is in progress)
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dayStats = byDay.get(toDayKey(checkDate));

      if (!dayStats || dayStats.total === 0) {
        if (i === 0) continue;
        break;
      }

      if (dayStats.completed === dayStats.total) {
        streak++;
      } else {
        if (i === 0) continue;
        break;
      }
    }

    // Get 7-day progress
    const progress = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dayStats = byDay.get(toDayKey(date)) || { completed: 0, total: 0 };

      progress.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        completed: dayStats.completed,
        total: dayStats.total,
        percentage: dayStats.total > 0 ? (dayStats.completed / dayStats.total) * 100 : 0
      });
    }

    res.json({
      completed: todayStats.completed,
      total: todayStats.total,
      percentage: todayStats.total > 0 ? (todayStats.completed / todayStats.total) * 100 : 0,
      streak,
      progress
    });
  } catch (error) {
    next(error);
  }
};
