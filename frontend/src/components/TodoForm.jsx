import React, { useState } from 'react';
import { Plus } from 'lucide-react';

const TodoForm = ({ onAdd }) => {
  const [text, setText] = useState('');
  const [category, setCategory] = useState('personal');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      const ok = await onAdd({ text: trimmed, category, date: new Date() });
      if (ok !== false) {
        setText('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a new task..."
          maxLength={500}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Category"
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="personal">Personal</option>
          <option value="work">Work</option>
          <option value="fitness">Fitness</option>
          <option value="learning">Learning</option>
        </select>
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 justify-center"
        >
          <Plus size={20} />
          Add
        </button>
      </form>
    </div>
  );
};

export default TodoForm;
