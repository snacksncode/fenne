const two = (part: number) => String(part).padStart(2, '0');

export const timeOf = (hour: number, minute: number) => `${two(hour)}:${two(minute)}`;

export function partsOf(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return { hour: hour!, minute: minute! };
}
