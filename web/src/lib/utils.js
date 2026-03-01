import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatTemperature(value) {
  return `${value.toFixed(1)}°C`;
}

export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString('zh-CN');
}
