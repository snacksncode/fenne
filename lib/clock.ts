const two = (part: number) => String(part).padStart(2, '0');

/** As the server writes a time of the day: "19:00". */
export const timeOf = (hour: number, minute: number) => `${two(hour)}:${two(minute)}`;

export function partsOf(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return { hour: hour!, minute: minute! };
}
