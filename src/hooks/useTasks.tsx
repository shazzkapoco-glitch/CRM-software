import { useState, useEffect } from "react";
import { Task, tasks as initialTasks } from "@/data/tasks";

const STORAGE_KEY = "crm_tasks";

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsedTasks = JSON.parse(stored);
        // Check if tasks have the category field, if not, use initial tasks
        if (parsedTasks.length > 0 && !parsedTasks[0].category) {
          console.log("Migrating tasks to include category field");
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTasks));
          return initialTasks;
        }
        return parsedTasks;
      } catch (e) {
        return initialTasks;
      }
    }
    return initialTasks;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (task: Omit<Task, "id">) => {
    const newTask = {
      ...task,
      id: Math.max(...tasks.map(t => t.id), 0) + 1,
    };
    setTasks([...tasks, newTask]);
  };

  const updateTaskStatus = (id: number, status: Task["status"]) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, status } : task
    ));
  };

  const updateTaskAssignee = (id: number, assignedTo: string) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, assignedTo } : task
    ));
  };

  const deleteTask = (id: number) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  return {
    tasks,
    addTask,
    updateTaskStatus,
    updateTaskAssignee,
    deleteTask,
  };
};
