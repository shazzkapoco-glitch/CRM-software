const XLSX = require('xlsx');
const fs = require('fs');

// Read the Excel file
const workbook = XLSX.readFile('.qodo/Strouden Digital Marketing Roadmap (1).xlsx');

// Get all sheet names
const sheetNames = workbook.SheetNames;
console.log('Sheet Names:', sheetNames);

// Parse all sheets
const allTasks = [];

sheetNames.forEach((sheetName) => {
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet);

  console.log(`\n=== ${sheetName} ===`);
  console.log(`Total rows: ${data.length}`);

  if (data.length > 0) {
    console.log('First row keys:', Object.keys(data[0]));
    console.log('Sample row:', data[0]);
  }

  // Store tasks with their category (sheet name)
  data.forEach((row, index) => {
    allTasks.push({
      category: sheetName,
      rowIndex: index + 1,
      data: row
    });
  });
});

// Save parsed data to JSON
fs.writeFileSync('parsed-tasks.json', JSON.stringify(allTasks, null, 2));
console.log('\n✅ Parsed tasks saved to parsed-tasks.json');
console.log(`Total tasks: ${allTasks.length}`);
