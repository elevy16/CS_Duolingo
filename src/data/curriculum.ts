import raw from './curriculum.json';
import type { Topic, Unit } from '../lib/types';

export const units = raw.units as Unit[];
export const topics = raw.topics as Topic[];
export const topicById = new Map(topics.map((t) => [t.id, t]));
export const topicsInUnit = (unitId: string) => topics.filter((t) => t.unit === unitId);
