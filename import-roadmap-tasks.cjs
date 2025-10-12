const fs = require('fs');

// Read parsed tasks
const allTasks = JSON.parse(fs.readFileSync('parsed-tasks.json', 'utf8'));

// Map Excel sheet names to CRM categories
const categoryMap = {
  'Road Map For SEO ': 'On Page SEO',
  'Ai SEO': 'On Page SEO',
  'Google Ads Road Map': 'Off Page SEO',
  'Social Media Road Map': 'Social Media',
  'GMB Road Map': 'GMB SEO',
  'SEO Meta Data': 'On Page SEO',
  'SEO Competitors': 'On Page SEO',
  'SEO Keywords Research': 'On Page SEO'
};

// Process tasks
const processedTasks = [];
let taskIdCounter = 1;

allTasks.forEach((item) => {
  const { category, data } = item;

  // Skip header row (where column names are)
  if (data['__EMPTY'] === 'Task' || data['Ai SEO'] === 'Task ID') {
    return;
  }

  // Get task details based on sheet structure
  let task, description, duration, status, comments;

  if (category === 'Road Map For SEO ' || category === 'Google Ads Road Map' ||
      category === 'Social Media Road Map' || category === 'GMB Road Map') {
    // Standard format with all columns
    task = data['__EMPTY'];
    description = data['__EMPTY_1'];
    duration = data['__EMPTY_2'] || 1;
    status = data['__EMPTY_3'] || 'Not Started';
    comments = data['__EMPTY_4'] || '';
  } else if (category === 'Ai SEO') {
    // Ai SEO format
    task = data['__EMPTY'];
    description = data['__EMPTY_1'];
    duration = 1;
    status = data['__EMPTY_2'] || 'Not Started';
    comments = '';
  } else {
    // Skip metadata sheets (SEO Meta Data, Competitors, Keywords)
    return;
  }

  // Skip if task is empty
  if (!task || task === '') {
    return;
  }

  // Map status
  const statusMap = {
    'Completed': 'Completed',
    'In Progress': 'In-progress',
    'Not Started': 'Not Started',
    'Pending': 'Not Started'
  };

  const mappedStatus = statusMap[status] || 'Not Started';
  const mappedCategory = categoryMap[category] || 'On Page SEO';

  processedTasks.push({
    id: taskIdCounter++,
    task: task,
    description: description || '',
    estimatedDuration: duration.toString(),
    status: mappedStatus,
    category: mappedCategory,
    comments: comments || '',
    assignedTo: null,
    starred: false,
    createdDate: new Date().toISOString().split('T')[0],
    dueDate: null
  });
});

// Group by category
const tasksByCategory = {
  'On Page SEO': [],
  'GMB SEO': [],
  'Off Page SEO': [],
  'Social Media': [],
  'Content Writing': []
};

processedTasks.forEach(task => {
  if (tasksByCategory[task.category]) {
    tasksByCategory[task.category].push(task);
  }
});

// Output summary
console.log('\n=== ROADMAP TASKS SUMMARY ===\n');
Object.keys(tasksByCategory).forEach(cat => {
  console.log(`${cat}: ${tasksByCategory[cat].length} tasks`);
});
console.log(`\nTotal tasks to import: ${processedTasks.length}`);

// Save processed tasks
fs.writeFileSync('roadmap-tasks.json', JSON.stringify(processedTasks, null, 2));
console.log('\n✅ Processed tasks saved to roadmap-tasks.json');
