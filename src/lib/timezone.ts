/**
 * Get current time in Pakistan timezone (GMT+5)
 * @returns ISO string with Pakistan time
 */
export const getPakistanTime = (): string => {
  const now = new Date();

  // Convert to Pakistan time (GMT+5)
  const pakistanTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Karachi' }));

  return pakistanTime.toISOString();
};

/**
 * Format timestamp for display in Pakistan timezone
 * @param timestamp ISO timestamp
 * @returns Formatted date and time string
 */
export const formatPakistanTime = (timestamp?: string): string => {
  if (!timestamp) return 'N/A';

  const date = new Date(timestamp);

  // Format: "Jan 15, 2025 at 3:45 PM PKT"
  return date.toLocaleString('en-US', {
    timeZone: 'Asia/Karachi',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }) + ' PKT';
};

/**
 * Format timestamp for display (short version)
 * @param timestamp ISO timestamp
 * @returns Short formatted time string
 */
export const formatPakistanTimeShort = (timestamp?: string): string => {
  if (!timestamp) return '';

  const date = new Date(timestamp);

  // Format: "3:45 PM"
  return date.toLocaleString('en-US', {
    timeZone: 'Asia/Karachi',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};
