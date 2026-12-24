import { Layers, Boxes, Hexagon, Orbit, Triangle, Diamond } from 'lucide-react';
const styles = [
  [Layers, 'bg-[#904b9a]'],
  [Boxes, 'bg-action'],
  [Hexagon, 'bg-[#c92f63]'],
  [Orbit, 'bg-[#1264a3]'],
  [Triangle, 'bg-[#ad6800]'],
  [Diamond, 'bg-[#057e96]'],
];
export function ProjectIcon({ project }) {
  const index = parseInt(project._id.slice(-4), 16) || 0;
  const [Icon, color] = styles[index % styles.length];
  return (
    <span
      className={'inline-grid shrink-0 place-items-center rounded-md text-white h-9 w-9 ' + color}
    >
      <Icon size={20} aria-hidden />
    </span>
  );
}
