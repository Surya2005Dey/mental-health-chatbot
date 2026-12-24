-- Seed self-care suggestions
-- Safe to run more than once: a suggestion is only added if its title is not in the table yet.
INSERT INTO self_care_suggestions (category, title, description, mood_range)
SELECT seed.category, seed.title, seed.description, seed.mood_range::int4range
FROM (VALUES
-- For low moods (1-2)
('breathing', 'Deep Breathing Exercise', 'Take 5 slow, deep breaths. Inhale for 4 counts, hold for 4, exhale for 6. This activates your parasympathetic nervous system.', '[1,3)'),
('movement', 'Gentle Stretching', 'Spend 5 minutes doing gentle stretches. Roll your shoulders, stretch your neck, and reach for the sky.', '[1,3)'),
('connection', 'Reach Out', 'Send a message to someone you trust. You don''t have to explain everything - just connecting can help.', '[1,3)'),
('grounding', '5-4-3-2-1 Grounding', 'Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, and 1 you can taste.', '[1,3)'),
('rest', 'Permission to Rest', 'It''s okay to take a break. Lie down for 10 minutes without any screens or distractions.', '[1,3)'),

-- For neutral moods (3)
('mindfulness', 'Mindful Moment', 'Pause for 2 minutes. Notice your breathing, the temperature of the air, sounds around you.', '[3,4)'),
('creativity', 'Quick Journaling', 'Write 3 things you''re grateful for today, no matter how small.', '[3,4)'),
('nature', 'Step Outside', 'Spend 5 minutes outside. Look at the sky, feel the air, notice nature around you.', '[3,4)'),
('hydration', 'Hydration Check', 'Drink a full glass of water. Dehydration can affect your mood more than you think.', '[3,4)'),

-- For good moods (4-5)
('growth', 'Learn Something New', 'Spend 15 minutes learning something that interests you - a new skill, topic, or language.', '[4,6)'),
('kindness', 'Random Act of Kindness', 'Do something nice for someone else. A compliment, helping hand, or small gift can spread joy.', '[4,6)'),
('movement', 'Energizing Walk', 'Take a brisk 15-minute walk. Movement when you''re feeling good amplifies positive emotions.', '[4,6)'),
('connection', 'Share Your Joy', 'Tell someone about something good that happened. Sharing positive experiences strengthens relationships.', '[4,6)'),
('reflection', 'Capture the Moment', 'Write about why you''re feeling good today. These notes can help during harder times.', '[4,6)')
) AS seed (category, title, description, mood_range)
WHERE NOT EXISTS (
  SELECT 1 FROM self_care_suggestions existing WHERE existing.title = seed.title
);
