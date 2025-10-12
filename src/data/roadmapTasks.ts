import { Task } from "./clients";

// One-time roadmap tasks template
export const ROADMAP_TASKS: Omit<Task, "id">[] = [
  // This file will be populated with the roadmap tasks
  // For now, we'll load them dynamically
];

// Function to get roadmap tasks from JSON
export const getRoadmapTasks = async (): Promise<Omit<Task, "id">[]> => {
  try {
    const response = await fetch('/roadmap-tasks.json');
    const tasks = await response.json();
    return tasks;
  } catch (error) {
    console.error('Error loading roadmap tasks:', error);
    return [];
  }
};
