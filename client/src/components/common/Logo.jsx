import { Link } from 'react-router-dom';
export function Logo({ className = '', showText = true, to = '/' }) {
  return (
    <Link
      to={to}
      aria-label="ProjectCamp home"
      className={
        'inline-flex items-center gap-2.5 text-[19px] font-extrabold tracking-[-.045em] ' +
        className
      }
    >
      <img className="rounded-[9px]" src="/favicon.svg" alt="" width="32" height="32" />
      {showText && 'ProjectCamp'}
    </Link>
  );
}
