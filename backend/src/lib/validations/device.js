import { z } from 'zod';

export const deviceIdSchema = z.string()
  .min(1, 'Device ID is required')
  .max(32, 'Device ID must be less than 32 characters')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Device ID can only contain letters, numbers, underscores, and hyphens');

export const createDeviceSchema = z.object({
  deviceId: deviceIdSchema,
  name: z.string().min(1, 'Name is required').max(100),
  location: z.string().max(200).optional(),
  firmwareVersion: z.string().max(20).optional(),
});

export const updateDeviceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  location: z.string().max(200).optional(),
  firmwareVersion: z.string().max(20).optional(),
  status: z.enum(['ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE']).optional(),
});

export const sensorConfigSchema = z.object({
  groupId: z.number().int().min(1).max(4),
  sensorId: z.number().int().min(1).max(4),
  name: z.string().max(100).optional(),
  location: z.string().max(200).optional(),
  enabled: z.boolean().optional(),
});

export const updateConfigSchema = z.object({
  ch3Threshold: z.number().min(-40).max(85).optional(),
  ch4StartThreshold: z.number().min(-40).max(85).optional(),
  ch4StopThreshold: z.number().min(-40).max(85).optional(),
  ch5Trigger35: z.boolean().optional(),
  ch5Trigger45: z.boolean().optional(),
  ch5Trigger55: z.boolean().optional(),
  ch5Duration: z.number().int().min(1).max(600).optional(),
  ch6Enabled: z.boolean().optional(),
  hysteresis: z.number().min(0).max(10).optional(),
  sensors: z.array(sensorConfigSchema).optional(),
});
