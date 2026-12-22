import type { GymEquipment } from '../types';

export const GYM_EQUIPMENT: GymEquipment[] = [
  { id: 'dumbbells', name: 'Dumbbells and adjustable benches', detail: '5 to 100 lb, with 12.5 and 17.5 lb' },
  { id: 'atlantis-benches', name: 'Olympic benches', detail: 'Flat, incline, decline and preset barbells' },
  { id: 'power-rack', name: 'Power cage and half rack', detail: 'Squats, deadlifts, pull-up bar' },
  { id: 'smith-machine', name: 'Smith machine', detail: 'Angled, counterbalanced' },
  { id: 'cable-tower', name: 'Cable stations', detail: 'Crossover and multi-station towers' },
  { id: 'strive-cybex', name: 'Upper-body machines', detail: 'Chest, shoulder, row, curl, fly, leg extension' },
  { id: 'plate-loaded', name: 'Plate-loaded rows', detail: 'T-bar row and high row' },
  { id: 'leg-press', name: 'Leg press and leg curl', detail: '45 degree sled and seated curl' },
  { id: 'assisted-pullup', name: 'Assisted pull-up and dip', detail: 'Counterweight machine' },
  { id: 'core-stations', name: 'Ab and back stations', detail: "Crunch machine, captain's chair, decline, back extension" },
  { id: 'turf-mat', name: 'Studio floor', detail: 'Mats, TRX, kettlebells, medicine balls, boxes' },
  { id: 'treadmill', name: 'Treadmills', detail: 'Or run outside' },
  { id: 'stair-elliptical', name: 'Stairs, ellipticals and rowers', detail: 'Cardio deck' },
];

export const EQUIPMENT_LABEL: Record<string, string> = {
  dumbbells: 'Dumbbell',
  'atlantis-benches': 'Barbell',
  'power-rack': 'Barbell',
  'smith-machine': 'Smith machine',
  'cable-tower': 'Cable',
  'strive-cybex': 'Machine',
  'plate-loaded': 'Machine',
  'leg-press': 'Machine',
  'assisted-pullup': 'Machine',
  'core-stations': 'Machine',
  'turf-mat': 'Floor',
  treadmill: 'Cardio',
  'stair-elliptical': 'Cardio',
};

export const EQUIPMENT_FILTERS = ['Dumbbell', 'Barbell', 'Cable', 'Machine', 'Smith machine', 'Floor', 'Cardio'];
